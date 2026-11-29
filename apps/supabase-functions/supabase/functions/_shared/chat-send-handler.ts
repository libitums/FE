// `POST /functions/v1/chat-send` — 턴 하나(API §2.1). 스트림 전 판정 1 ~ 12는 HTTP 오류, 그 뒤는 SSE 이벤트입니다.
//
// 흐름: 판정(gate) → 체험 · 크레딧 예약과 유저 메시지 저장(begin, 한 트랜잭션) → SSE 시작 → 턴(`chat-send-turn.ts`) →
//   스트림을 닫은 뒤 추천 답변 칩 저장(만들었으면) → 턴 뒤 작업(기억 추출 · 요약, `companion-after-turn.ts`).
// 앱이 연결을 끊어도 턴과 뒤 작업은 끝까지 돕니다(`waitUntil`).
//
// 플레이그라운드 경로: `Authorization: Bearer <서버 키>` + `x-companion-user-id: <시험 계정 id>`. 서버 키를 가진 ops-dashboard만
// 쓸 수 있고, 판정은 같은 시험 계정 검사를 지납니다.

import type {
  BeginResult,
  ChatSendDeps,
  GateResult,
  LearningContext,
} from "./chat-send.contract.ts";
import type { TurnOutcome, TurnStatus } from "./chat-send-finish.ts";
import {
  callerUserId,
  createSink,
  errorResponse,
  preStreamCodes,
  readBody,
} from "./chat-send-http.ts";
import { resolveChoice } from "./chat-send-choice.ts";
import {
  claimQuizAnswer,
  quizDirective,
  quizResultOf,
  recordQuizAnswer,
} from "./chat-send-quiz.ts";
import { turnPhotosNote } from "./chat-send-photos.ts";
import {
  claimStory,
  storyContextNote,
  withPhotos,
  withQuiz,
  withStoryNote,
} from "./chat-send-story.ts";
import { runTurn, type TurnContext } from "./chat-send-turn.ts";
import { memoryLine } from "./companion-memory.ts";
import { runAfterTurn } from "./companion-after-turn.ts";
import { saveSuggestions } from "./companion-suggest-generate.ts";
import type { PreStreamErrorCode } from "./companion-contract/index.ts";
import { callRpc } from "./companion-rpc.ts";
import { createUsageCollector, usageLine } from "./companion-usage.ts";
import { handleMissionTurn, isMissionTurnRequest } from "./mission-turn-handler.ts";

// 지난 대화는 마지막 요약 뒤 메시지 전부다(마이그레이션 20261120). 요약 뒤 남는 최근 메시지가 `historyKeep`개이고,
// 그 밖이 `settings.summary_after`개 쌓이면 요약되어 빠진다(기본 20 ~ 49개). `historyCap`은 요약이 계속 실패할 때의 상한이다.
const historyKeep = 20;
const historyCap = 100;
const expressionLimit = 40;
const defaultPingIntervalMs = 15_000;
const afterTurnTimeoutMs = 30_000;

// ------------------------------------------------------------------ 핸들러

export function createChatSendHandler(deps: ChatSendDeps): (request: Request) => Promise<Response> {
  return async (request) => {
    const respond = (response: Response, outcome?: string) => {
      deps.log({
        event: "chat_send",
        status: response.status,
        ...(outcome === undefined ? {} : { outcome }),
      });
      return response;
    };

    if (request.method !== "POST") return respond(errorResponse("method_not_allowed"));
    // 롤플레이 미션 턴(ADR-0193) — 본문에 `conversation_id`가 있으면 미션 갈래로 간다. 아래 컴패니언 턴은 그대로다.
    if (await isMissionTurnRequest(request)) return handleMissionTurn(deps, request);
    const { env, llm } = deps;
    if (env === null || llm === null) return respond(errorResponse("server_misconfigured"));

    const caller = await callerUserId(deps, env, request);
    if (caller === null) return respond(errorResponse("invalid_session"));

    const checked = await readBody(request);
    if (!checked.ok) return respond(checked.response);
    const body = checked.body;

    // 친구 스토리 답장(ADR-0178 D6): 첫 답장 무료는 관문 **전에** 판정한다 — 무료면 금액 0 예약이 먼저 서고, 관문의 엽전 부족 판정과
    // 시작(`begin_turn`)이 그 예약을 그대로 쓴다. 실패하면 보통 턴(값은 보통).
    const story =
      body.story_id === undefined
        ? null
        : await claimStory(deps.outbound, env, {
            userId: caller.userId,
            storyId: body.story_id,
            characterId: body.character_id,
            clientMessageId: body.client_message_id,
            now: new Date(deps.nowMs()).toISOString(),
          });

    // 덕수쌤 퀴즈의 답(ADR-0191 D14): 스토리 답장과 같은 자리(관문 전) — 답이면 금액 0 예약이 먼저 선다. 스토리 답장 턴은 퀴즈가 아니다.
    const quiz =
      body.story_id !== undefined || body.replaces_message_id !== undefined
        ? null
        : await claimQuizAnswer(deps.outbound, env, {
            userId: caller.userId,
            characterId: body.character_id,
            clientMessageId: body.client_message_id,
            text: body.text,
            now: new Date(deps.nowMs()).toISOString(),
          });

    let gate: GateResult;
    try {
      gate = await callRpc<GateResult>(deps.outbound, env, "companion_turn_gate", {
        p_user_id: caller.userId,
        p_character_id: body.character_id,
        p_client_message_id: body.client_message_id,
        p_now: new Date(deps.nowMs()).toISOString(),
        p_region: body.client_region ?? null,
      });
    } catch {
      return respond(errorResponse("internal_error"), "gate_failed");
    }
    if (gate.result !== "ok") {
      const code = preStreamCodes.has(gate.result)
        ? (gate.result as PreStreamErrorCode)
        : "internal_error";
      return respond(errorResponse(code, "detail" in gate ? gate.detail : undefined), code);
    }

    // 반복 위반 수 · 기억 가득 참(마이그레이션 20261117). 읽지 못해도 턴은 돈다 — 입력 차단은 회피(`deflect`)로 답한다(ADR-0152 D2).
    const status = callRpc<TurnStatus | null>(deps.outbound, env, "companion_turn_status", {
      p_user_id: caller.userId,
      p_character_id: body.character_id,
      p_now: new Date(deps.nowMs()).toISOString(),
    })
      .then((value) => (typeof value?.strikes === "number" ? value : null))
      .catch(() => null);
    // 스토리 맥락(ADR-0191 D9) — 학습자의 살아 있는 내 스토리 · 이 인물의 최근 스토리. 읽지 못해도 턴은 돈다.
    const storyNote = storyContextNote(deps.outbound, env, {
      userId: caller.userId,
      characterId: body.character_id,
      now: new Date(deps.nowMs()).toISOString(),
    });
    // 이 대화 창의 완성 스냅샷(ADR-0215) — 시작과 동시에 읽는다. 읽지 못해도 턴은 돈다.
    const photos = turnPhotosNote(deps.outbound, env, {
      userId: caller.userId,
      characterId: body.character_id,
      replacesMessageId: body.replaces_message_id,
    });
    let begun: BeginResult;
    let learning: LearningContext;
    try {
      [begun, learning] = await Promise.all([
        // 고쳐서 다시 보내기(마이그레이션 20261124): 이전 턴을 숨기고 같은 시작을 한 트랜잭션에서 — 시작이 막히면 숨기기도 되돌린다.
        callRpc<BeginResult>(
          deps.outbound,
          env,
          body.replaces_message_id === undefined
            ? "companion_begin_turn"
            : "companion_begin_replacement",
          {
            p_user_id: caller.userId,
            p_character_id: body.character_id,
            p_client_message_id: body.client_message_id,
            p_text: body.text,
            p_input_mode: body.input_mode,
            p_history_limit: historyCap,
            p_region: body.client_region ?? null,
            p_now: new Date(deps.nowMs()).toISOString(),
            ...(body.replaces_message_id === undefined
              ? {}
              : { p_replaces_message_id: body.replaces_message_id }),
          },
        ),
        callRpc<LearningContext>(deps.outbound, env, "companion_learning_context", {
          p_user_id: caller.userId,
          p_limit: expressionLimit,
        }),
      ]);
    } catch {
      return respond(errorResponse("internal_error"), "begin_failed");
    }
    // 판정 10 · 11(M4): 체험 한도 · 크레딧 부족이면 아무것도 저장하지 않고 402. 고칠 메시지가 마지막이 아니면 409.
    if (begun.result !== "ok") {
      return respond(errorResponse(begun.result, begun.detail), begun.result);
    }
    const turn = begun;

    const turnStatus = await status;
    const sink = createSink(deps.pingIntervalMs ?? defaultPingIntervalMs);
    const usage = createUsageCollector();
    const context: TurnContext = {
      deps,
      env,
      llm: llm.withUsage?.(usage.record) ?? llm,
      sink,
      body,
      userId: caller.userId,
      gate: gate as Extract<GateResult, { result: "ok" }>,
      turn,
      learning,
      status: turnStatus,
      choice: resolveChoice(body, turnStatus),
      assistantMessageId: deps.randomUuid(),
      playground: caller.playground,
      historyKeep,
      usage,
      story: withPhotos(
        withQuiz(withStoryNote(story, await storyNote), quiz === null ? null : quizDirective(quiz)),
        await photos,
      ),
    };
    const work = runTurn(context)
      .catch((): TurnOutcome => {
        sink.send({ event: "error", data: { code: "internal_error", retryable: true } });
        return { outcome: "internal_error", afterTurn: null };
      })
      .then(async ({ outcome, afterTurn, suggestions, quiz: judged }) => {
        sink.close();
        const turnUsage = usageLine(usage.summary());
        const storyLog =
          (story === null ? "" : ` story=${story.result}`) +
          (quiz === null ? "" : ` quiz=${quiz.attempt}:${quizResultOf(quiz, judged)}`);
        // 퀴즈의 답은 턴이 끝났을 때만 센다 — 실패한 턴은 예약이 풀려 그 차례가 다음 메시지로 넘어간다.
        if (quiz !== null && outcome === "complete")
          await recordQuizAnswer(deps.outbound, env, {
            userId: caller.userId,
            clientMessageId: body.client_message_id,
            result: quizResultOf(quiz, judged),
            now: new Date(deps.nowMs()).toISOString(),
          });
        deps.log({
          event: "chat_send",
          status: "stream",
          outcome: `${turnUsage === "" ? outcome : `${outcome} usage ${turnUsage}`}${storyLog}`,
        });
        // 입력 출처를 유저 메시지에, 앞 캐릭터 메시지의 칩 셋에 결과(고름 · 고침 · 무시)를 적는다. 실패해도 턴은 끝났다.
        await callRpc(deps.outbound, env, "companion_record_choice", {
          p_user_message_id: turn.userMessageId,
          p_choice: context.choice,
        }).catch(() =>
          deps.log({ event: "chat_send", status: "stream", outcome: "record_choice_failed" }),
        );
        // 칩은 끝(finish)이 캐릭터 메시지를 만든 뒤에야 붙일 수 있다 — `done`을 늦추지 않게 스트림을 닫고 저장한다.
        if (suggestions) {
          const saved = await saveSuggestions(deps.outbound, env, {
            userId: caller.userId,
            messageId: context.assistantMessageId,
            items: suggestions.items,
            candidates: suggestions.candidates,
            ms: suggestions.ms,
            model: llm.model,
            createdAt: new Date(deps.nowMs()).toISOString(),
            playground: caller.playground,
          });
          if (!saved)
            deps.log({ event: "chat_send", status: "stream", outcome: "suggestions_save_failed" });
        }
        if (afterTurn === null) return;
        const afterUsage = createUsageCollector();
        try {
          const result = await runAfterTurn(
            deps.outbound,
            env,
            llm.withUsage?.(afterUsage.record) ?? llm,
            afterTurn,
            afterTurnTimeoutMs,
          );
          const line = usageLine(afterUsage.summary());
          deps.log({
            event: "companion_after_turn",
            status: "stream",
            outcome: `${memoryLine(result)} summarized=${result.summarized}${line === "" ? "" : ` usage ${line}`}`,
          });
        } catch {
          deps.log({ event: "companion_after_turn", status: "stream", outcome: "failed" });
        }
      });
    deps.waitUntil?.(work);

    return new Response(sink.stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        "X-Accel-Buffering": "no",
      },
    });
  };
}
