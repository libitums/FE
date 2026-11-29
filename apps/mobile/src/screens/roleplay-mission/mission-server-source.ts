// 롤플레이 미션의 서버 출처입니다(ADR-0193, PRD §6) — 가짜 출처(`mission-fake-source.ts`)와 같은 포트(`MissionSource`)를
// 실제 서버로 채웁니다: 목록 `companion_list_missions()` · 시작 `mission-start` · 턴 `chat-send` + `conversation_id`(SSE —
// 메신저와 같은 호스트 스트림) · 힌트 `mission-hint` · 끝내기/채점 `mission-finish` · 받아 적기 `mission-stt`(호스트가 WAV를
// multipart로 올림) · 합성 `mission-tts`. 인증 · 오프라인 · 전송은 메신저 결선(`companion-api.ts`)과 같습니다.
// 목록 · 끝내기 말고는 **던지지 않습니다** — 실패는 포트의 실패 값(거절 · `unavailable` · `failed`)으로 돌려줍니다.
// 목록은 실패하면 거절합니다(목록 훅이 미션 항목을 세우지 않음), 끝내기도 실패하면 거절합니다(채점 실패 · 다시 시도).

import type { HttpRequestInit, SupabaseConfig } from "../../lib/auth-session.contract";
import { bearerHeaders } from "../../lib/auth-request";
import type { ChatStreamClient } from "../../lib/chat-stream.contract";
import type { RecorderUpload } from "../../lib/mission-recorder";
import { isSuccessStatus, type AuthRequestOutcome } from "../../lib/supabase-transport";
import {
  errorCodeOf,
  missionFinishOf,
  missionHintOf,
  missionListOf,
  missionStartOf,
  missionSttOf,
  missionTtsOf,
} from "./mission-server-parse";
import type { MissionSource, MissionStartRejection } from "./roleplay-mission.contract";

/** 서버 계약 판(`@libitums/companion-contract`의 `CONTRACT_VERSION`) — 값을 가져오면 zod가 번들에 들어가 숫자만 둡니다(메신저와 같음). */
export const MISSION_CONTRACT_VERSION = 1;
/** 요청마다의 제한 시간 — 모델을 부르는 힌트 · 채점은 길게(서버 상한 안), 나머지는 시작 · 합성 정도. */
export const MISSION_TIMEOUT_MS = { start: 20_000, hint: 20_000, finish: 45_000, tts: 20_000 };
/** 채점 중(202 `grading_in_progress`) · 연결 실패면 이만큼 쉬고 같은 요청을 다시 보냅니다 — 몇 번 불러도 같은 결과(계약). */
export const MISSION_FINISH_RETRY = { attempts: 4, waitMs: 3_000 };

type Post = (
  build: (config: SupabaseConfig) => { url: string; init: HttpRequestInit },
  timeoutMs?: number,
) => Promise<AuthRequestOutcome>;

export type MissionAudioUpload = (
  path: string,
  url: string,
  headers: Readonly<Record<string, string>>,
  fields: Readonly<Record<string, string>>,
) => Promise<RecorderUpload>;

export type MissionRemoteDeps = {
  readonly token: () => Promise<string | null>;
  readonly config: () => SupabaseConfig | null;
  readonly post: Post;
  readonly stream: () => ChatStreamClient;
  /** 턴의 멱등 키(`client_message_id`, uuid v4). */
  readonly uuid: () => string;
  readonly wait: (ms: number) => Promise<void>;
  /** 기기가 오프라인인지 — 참이면 턴 스트림을 열지 않습니다. */
  readonly isOffline?: () => boolean;
  /** 녹음 파일을 올리는 호스트(`MissionRecorderModule.upload`). 없으면 받아 적기는 실패입니다. */
  readonly upload: MissionAudioUpload | null;
};

/** 서버 응답 하나 — 200대 본문 · 오류 코드(상태 · 본문의 `error`) · 연결 실패(로그인 · 설정 없음 포함). */
type Reply =
  | { readonly kind: "ok"; readonly status: number; readonly body: string }
  | { readonly kind: "error"; readonly status: number; readonly code: string | null }
  | { readonly kind: "network" };

const START_REJECTIONS: Readonly<Record<string, MissionStartRejection>> = {
  insufficient_credits: "insufficient_credits",
  trial_exhausted: "insufficient_credits",
  not_available: "not_available",
  mission_not_found: "not_available",
  age_restricted: "age_restricted",
  usage_time_limit: "usage_time_limit",
  temporarily_blocked: "temporarily_blocked",
};

/** `mission-start`의 오류 코드 → 미리보기 안내. 그 밖(인증 · 서버 오류 · 연결)은 「다시 시도」(`network`). */
export function missionStartRejectionOf(code: string | null): MissionStartRejection {
  return (code === null ? undefined : START_REJECTIONS[code]) ?? "network";
}

export function createMissionRemote(deps: MissionRemoteDeps): MissionSource {
  const call = async (path: string, body: unknown, timeoutMs?: number): Promise<Reply> => {
    try {
      const token = await deps.token();
      if (token === null) return { kind: "network" };
      const outcome = await deps.post(
        (config) => ({
          url: `${config.url}${path}`,
          init: {
            method: "POST",
            headers: bearerHeaders(config, token),
            body: JSON.stringify(body),
          },
        }),
        timeoutMs,
      );
      if (!outcome.ok) return { kind: "network" };
      if (isSuccessStatus(outcome.status) && outcome.status !== 202)
        return { kind: "ok", status: outcome.status, body: outcome.bodyText };
      return { kind: "error", status: outcome.status, code: errorCodeOf(outcome.bodyText) };
    } catch {
      return { kind: "network" };
    }
  };
  const fn = (name: string, fields: Record<string, unknown>) => ({
    path: `/functions/v1/${name}`,
    body: { contract_version: MISSION_CONTRACT_VERSION, ...fields },
  });

  const finishOnce = async (conversationId: string, abandon: boolean) => {
    const request = fn("mission-finish", {
      conversation_id: conversationId,
      ...(abandon ? { abandon: true } : {}),
    });
    return call(request.path, request.body, MISSION_TIMEOUT_MS.finish);
  };

  return {
    list: async () => {
      const reply = await call("/rest/v1/rpc/companion_list_missions", {});
      const list = reply.kind === "ok" ? missionListOf(reply.body) : null;
      if (list === null) throw new Error("mission list unavailable");
      return list;
    },
    start: async (missionId) => {
      const request = fn("mission-start", { mission_id: missionId });
      const reply = await call(request.path, request.body, MISSION_TIMEOUT_MS.start);
      if (reply.kind === "ok") {
        const value = missionStartOf(reply.body);
        return value === null ? { kind: "rejected", code: "network" } : { kind: "started", value };
      }
      return {
        kind: "rejected",
        code: reply.kind === "error" ? missionStartRejectionOf(reply.code) : "network",
      };
    },
    sendTurn: (request, listener) => openMissionTurn(deps, request, listener),
    hint: async (conversationId) => {
      const request = fn("mission-hint", { conversation_id: conversationId });
      const reply = await call(request.path, request.body, MISSION_TIMEOUT_MS.hint);
      const value = reply.kind === "ok" ? missionHintOf(reply.body) : null;
      return value === null ? { kind: "unavailable" } : { kind: "hint", value };
    },
    finish: async (conversationId, abandon) => {
      for (let attempt = 1; ; attempt += 1) {
        const reply = await finishOnce(conversationId, abandon);
        if (reply.kind === "ok") {
          const value = missionFinishOf(reply.body);
          if (value !== null) return value;
          throw new Error("mission finish: bad response");
        }
        const again =
          reply.kind === "network" || reply.status === 202 || reply.code === "grading_in_progress";
        if (!again || abandon || attempt >= MISSION_FINISH_RETRY.attempts)
          throw new Error(
            `mission finish: ${reply.kind === "error" ? String(reply.code) : "network"}`,
          );
        await deps.wait(MISSION_FINISH_RETRY.waitMs);
      }
    },
    transcribe: async (conversationId, clip) => {
      const failed = (error: string) => ({ kind: "failed" as const, error });
      try {
        const token = await deps.token();
        const config = deps.config();
        if (deps.upload === null) return failed("voice_not_configured");
        if (token === null || config === null) return failed("invalid_session");
        const headers = { apikey: config.anonKey, Authorization: `Bearer ${token}` };
        const result = await deps.upload(
          clip.uri,
          `${config.url}/functions/v1/mission-stt`,
          headers,
          {
            contract_version: String(MISSION_CONTRACT_VERSION),
            conversation_id: conversationId,
          },
        );
        if (result.kind !== "response") return failed("speech_unavailable");
        if (isSuccessStatus(result.status)) {
          const value = missionSttOf(result.body);
          return value === null ? failed("speech_unavailable") : { kind: "heard", ...value };
        }
        return failed(errorCodeOf(result.body) ?? "speech_unavailable");
      } catch {
        return failed("speech_unavailable");
      }
    },
    speak: async (conversationId, request) => {
      const body = fn("mission-tts", { conversation_id: conversationId, ...request });
      const reply = await call(body.path, body.body, MISSION_TIMEOUT_MS.tts);
      const value = reply.kind === "ok" ? missionTtsOf(reply.body) : null;
      return value === null ? { kind: "failed" } : { kind: "audio", ...value };
    },
  };
}

/**
 * 미션 턴 하나 — `chat-send`에 `conversation_id`를 실어 메신저와 같은 호스트 스트림으로 받습니다. 이벤트는 이름 · JSON 글자
 * 그대로 넘기고, 스트림 전에 거절되면(HTTP 오류) 그 코드를 `error` 이벤트로 바꿔 넘깁니다(판의 리듀서가 실패 줄로 닫음).
 * 연결이 끊기면 이벤트 없이 `onEnd`만 — 리듀서가 「보내지 못함」으로 닫습니다. `onEnd`는 정확히 한 번입니다.
 */
function openMissionTurn(
  deps: MissionRemoteDeps,
  request: Parameters<MissionSource["sendTurn"]>[0],
  listener: Parameters<MissionSource["sendTurn"]>[1],
): () => void {
  let cancelled = false;
  let ended = false;
  let cancelStream: (() => void) | null = null;
  const end = () => {
    if (ended) return;
    ended = true;
    listener.onEnd();
  };
  const fail = (code: string, retryable: boolean) => {
    if (ended) return;
    listener.onEvent("error", JSON.stringify({ code, retryable }));
    end();
  };
  void (async () => {
    try {
      const token = await deps.token();
      const config = deps.config();
      if (cancelled) return end();
      if (deps.isOffline?.() === true) return end();
      if (token === null || config === null) return fail("invalid_session", false);
      const handle = deps.stream().open(
        {
          url: `${config.url}/functions/v1/chat-send`,
          headers: { ...bearerHeaders(config, token), Accept: "text/event-stream" },
          body: JSON.stringify({
            contract_version: MISSION_CONTRACT_VERSION,
            conversation_id: request.conversationId,
            client_message_id: deps.uuid(),
            text: request.text,
            input_mode: request.inputMode,
          }),
        },
        {
          onOpen: () => undefined,
          onEvent: (event) => {
            if (!ended) listener.onEvent(event.event, event.data);
          },
          onEnd: (reason, detail) => {
            if (reason !== "http-error") return end();
            const code = errorCodeOf(detail) ?? "internal_error";
            fail(code, code === "internal_error" || code === "rate_limited");
          },
        },
      );
      cancelStream = handle.cancel;
    } catch {
      end();
    }
  })();
  return () => {
    cancelled = true;
    if (cancelStream === null) end();
    else cancelStream();
  };
}
