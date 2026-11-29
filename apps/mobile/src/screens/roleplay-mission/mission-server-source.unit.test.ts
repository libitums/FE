import {
  CONTRACT_VERSION,
  missionFinishRequestSchema,
  missionHintRequestSchema,
  missionStartRequestSchema,
  missionSttFieldsSchema,
  missionTtsRequestSchema,
  missionTurnRequestSchema,
} from "@libitums/companion-contract";
import {
  missionFinishFixtures,
  missionHintFixture,
  missionListFixture,
  missionStartFixture,
  missionSttFixtures,
  missionTtsFixture,
  missionVoiceErrorFixtures,
} from "@libitums/companion-contract/fixtures";
import { describe, expect, test } from "vitest";

import type { HttpRequestInit } from "../../lib/auth-session.contract";
import type { ChatStreamHandlers, ChatStreamRequest } from "../../lib/chat-stream.contract";
import {
  createMissionRemote,
  MISSION_CONTRACT_VERSION,
  MISSION_FINISH_RETRY,
  missionStartRejectionOf,
} from "./mission-server-source";
import type { MissionAudioUpload, MissionRemoteDeps } from "./mission-server-source";
import type { AuthRequestOutcome } from "../../lib/supabase-transport";

// `unit` 계층(MS-U1 ~): 미션 서버 출처 — 요청이 계약 스키마를 지키는가, 계약 fixture 응답을 그대로 돌려주는가, 오류 · 연결 실패가
// 포트의 실패 값으로 접히는가. 서버는 가짜 응답(상태 · 본문)입니다.

const config = { url: "https://ref.supabase.co", anonKey: "anon" };
const conversation = missionStartFixture.conversationId;
type Sent = { url: string; init: HttpRequestInit; timeoutMs: number | undefined };
type Reply = AuthRequestOutcome | ((sent: Sent) => AuthRequestOutcome);

const ok = (body: unknown, status = 200): AuthRequestOutcome => ({
  ok: true,
  status,
  bodyText: JSON.stringify(body),
});
const err = (error: string, status: number): AuthRequestOutcome =>
  ok({ error, retryable: false }, status);
const network: AuthRequestOutcome = { ok: false, reason: "network" };

function harness(replies: Reply[], extra: Partial<MissionRemoteDeps> = {}) {
  const sent: Sent[] = [];
  const streams: {
    request: ChatStreamRequest;
    handlers: ChatStreamHandlers;
    cancelled: boolean;
  }[] = [];
  const waits: number[] = [];
  const deps: MissionRemoteDeps = {
    token: async () => "token",
    config: () => config,
    post: async (build, timeoutMs) => {
      const request = { ...build(config), timeoutMs };
      sent.push(request);
      const reply = replies.shift() ?? network;
      return typeof reply === "function" ? reply(request) : reply;
    },
    stream: () => ({
      open: (request, handlers) => {
        const entry = { request, handlers, cancelled: false };
        streams.push(entry);
        return { streamId: "s", cancel: () => void (entry.cancelled = true) };
      },
      dispose: () => undefined,
    }),
    uuid: () => "1b4e28ba-2fa1-4d2b-8f0e-3c5a6b7c8d9e",
    wait: async (ms) => void waits.push(ms),
    upload: null,
    ...extra,
  };
  return { source: createMissionRemote(deps), sent, streams, waits };
}

const bodyOf = (sent: Sent | undefined): unknown => JSON.parse(String(sent?.init.body ?? "null"));

describe("MS-U1 요청 · 응답이 계약대로", () => {
  test("계약 판이 패키지와 같다", () => {
    expect(MISSION_CONTRACT_VERSION).toBe(CONTRACT_VERSION);
  });

  test("목록 — RPC를 부르고 계약 fixture를 그대로 돌려준다", async () => {
    const { source, sent } = harness([ok(missionListFixture)]);
    await expect(source.list()).resolves.toEqual(missionListFixture);
    expect(sent[0]?.url).toBe("https://ref.supabase.co/rest/v1/rpc/companion_list_missions");
    expect(sent[0]?.init.headers).toMatchObject({ Authorization: "Bearer token", apikey: "anon" });
  });

  test("목록 — 실패 · 모양이 틀리면 거절한다(미션 항목이 서지 않음)", async () => {
    await expect(harness([network]).source.list()).rejects.toThrow(/mission/);
    await expect(harness([ok({ missions: "x" })]).source.list()).rejects.toThrow(/mission/);
  });

  test("시작 · 힌트 · 끝내기 · 합성 — 본문이 계약 스키마를 지키고 응답 fixture를 그대로 돌려준다", async () => {
    const { source, sent } = harness([
      ok(missionStartFixture),
      ok(missionHintFixture),
      ok(missionFinishFixtures["finish-graded"]),
      ok(missionTtsFixture),
    ]);
    await expect(source.start("u06-cafe")).resolves.toEqual({
      kind: "started",
      value: missionStartFixture,
    });
    await expect(source.hint(conversation)).resolves.toEqual({
      kind: "hint",
      value: missionHintFixture,
    });
    await expect(source.finish(conversation, false)).resolves.toEqual(
      missionFinishFixtures["finish-graded"],
    );
    await expect(source.speak(conversation, { kind: "hint", hint_no: 1 })).resolves.toEqual({
      kind: "audio",
      ...missionTtsFixture,
    });
    expect(sent.map((entry) => entry.url.split("/functions/v1/")[1])).toEqual([
      "mission-start",
      "mission-hint",
      "mission-finish",
      "mission-tts",
    ]);
    expect(missionStartRequestSchema.safeParse(bodyOf(sent[0])).success).toBe(true);
    expect(missionHintRequestSchema.safeParse(bodyOf(sent[1])).success).toBe(true);
    expect(missionFinishRequestSchema.safeParse(bodyOf(sent[2])).success).toBe(true);
    expect(missionTtsRequestSchema.safeParse(bodyOf(sent[3])).success).toBe(true);
    expect(sent.every((entry) => (entry.timeoutMs ?? 0) >= 20_000)).toBe(true);
  });

  test("그만두기 — `abandon: true`를 싣고 한 번만 보낸다", async () => {
    const { source, sent } = harness([ok(missionFinishFixtures["finish-abandoned"])]);
    await source.finish(conversation, true);
    expect(bodyOf(sent[0])).toEqual({
      contract_version: 1,
      conversation_id: conversation,
      abandon: true,
    });
  });
});

describe("MS-U2 거절 · 실패", () => {
  test.each([
    ["insufficient_credits", "insufficient_credits"],
    ["trial_exhausted", "insufficient_credits"],
    ["not_available", "not_available"],
    ["mission_not_found", "not_available"],
    ["age_restricted", "age_restricted"],
    ["usage_time_limit", "usage_time_limit"],
    ["temporarily_blocked", "temporarily_blocked"],
    ["internal_error", "network"],
    ["invalid_session", "network"],
    [null, "network"],
  ])("시작 오류 %s → %s", (code, expected) => {
    expect(missionStartRejectionOf(code)).toBe(expected);
  });

  test("시작 — 403 not_available · 연결 실패 · 로그인 없음 · 모양 틀림", async () => {
    await expect(harness([err("not_available", 403)]).source.start("u06-cafe")).resolves.toEqual({
      kind: "rejected",
      code: "not_available",
    });
    await expect(harness([network]).source.start("u06-cafe")).resolves.toEqual({
      kind: "rejected",
      code: "network",
    });
    const signedOut = harness([], { token: async () => null });
    await expect(signedOut.source.start("u06-cafe")).resolves.toMatchObject({ code: "network" });
    expect(signedOut.sent).toHaveLength(0);
    await expect(harness([ok({ conversationId: 1 })]).source.start("x")).resolves.toMatchObject({
      code: "network",
    });
  });

  test("힌트 — 409 hint_limit · 503 hint_unavailable · 연결 실패는 unavailable", async () => {
    for (const reply of [err("hint_limit", 409), err("hint_unavailable", 503), network])
      await expect(harness([reply]).source.hint(conversation)).resolves.toEqual({
        kind: "unavailable",
      });
  });

  test("끝내기 — 채점 중(202) · 연결 실패는 쉬고 다시, 그 밖의 오류 · 상한이면 거절", async () => {
    const busy = ok({ error: "grading_in_progress", retryable: true }, 202);
    const retried = harness([busy, network, ok(missionFinishFixtures["finish-grading-failed"])]);
    await expect(retried.source.finish(conversation, false)).resolves.toEqual(
      missionFinishFixtures["finish-grading-failed"],
    );
    expect(retried.waits).toEqual([MISSION_FINISH_RETRY.waitMs, MISSION_FINISH_RETRY.waitMs]);
    await expect(
      harness([err("mission_not_ended", 409)]).source.finish(conversation, false),
    ).rejects.toThrow(/mission/);
    const always = harness(Array.from({ length: MISSION_FINISH_RETRY.attempts }, () => busy));
    await expect(always.source.finish(conversation, false)).rejects.toThrow(/mission/);
    expect(always.sent).toHaveLength(MISSION_FINISH_RETRY.attempts);
  });

  test("합성 — 오류는 조용히 failed", async () => {
    await expect(
      harness([err("tts_unavailable", 503)]).source.speak(conversation, {
        kind: "hint",
        hint_no: 1,
      }),
    ).resolves.toEqual({ kind: "failed" });
  });
});

describe("MS-U3 받아 적기 — 호스트가 WAV를 multipart로 올린다", () => {
  const clip = { uri: "/tmp/mission-recordings/a.wav", seconds: 1.6 };
  const withUpload = (result: Awaited<ReturnType<MissionAudioUpload>>) => {
    const calls: Parameters<MissionAudioUpload>[] = [];
    const upload: MissionAudioUpload = async (...args) => {
      calls.push(args);
      return result;
    };
    return { ...harness([], { upload }), calls };
  };

  test("200 — 주소 · 머리 · 글 칸이 계약대로이고 응답을 그대로 돌려준다", async () => {
    const body = JSON.stringify(missionSttFixtures.ok);
    const { source, calls } = withUpload({ kind: "response", status: 200, body });
    await expect(source.transcribe(conversation, clip)).resolves.toEqual({
      kind: "heard",
      ...missionSttFixtures.ok,
    });
    const [path, url, headers, fields] = calls[0] ?? [];
    expect([path, url]).toEqual([clip.uri, "https://ref.supabase.co/functions/v1/mission-stt"]);
    expect(headers).toEqual({ apikey: "anon", Authorization: "Bearer token" });
    const parsed = missionSttFieldsSchema.safeParse({
      contract_version: Number(fields?.contract_version),
      conversation_id: fields?.conversation_id,
    });
    expect(parsed.success).toBe(true);
  });

  test("오류 본문의 코드 · 연결 실패 · 모듈 없음", async () => {
    const empty = missionVoiceErrorFixtures["speech-empty"];
    const failed = withUpload({
      kind: "response",
      status: empty.status,
      body: JSON.stringify(empty.body),
    });
    await expect(failed.source.transcribe(conversation, clip)).resolves.toEqual({
      kind: "failed",
      error: "speech_empty",
    });
    await expect(
      withUpload({ kind: "network" }).source.transcribe(conversation, clip),
    ).resolves.toEqual({
      kind: "failed",
      error: "speech_unavailable",
    });
    await expect(harness([]).source.transcribe(conversation, clip)).resolves.toEqual({
      kind: "failed",
      error: "voice_not_configured",
    });
  });
});

describe("MS-U4 턴 — chat-send + conversation_id, 메신저와 같은 SSE", () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  const turn = () => {
    const h = harness([]);
    const events: [string, string][] = [];
    let ends = 0;
    const cancel = h.source.sendTurn(
      { conversationId: conversation, text: "아메리카노 주세요", inputMode: "voice" },
      { onEvent: (event, data) => void events.push([event, data]), onEnd: () => void (ends += 1) },
    );
    return { ...h, events, ends: () => ends, cancel };
  };

  test("요청이 미션 턴 스키마를 지키고 이벤트를 그대로 넘긴다", async () => {
    const t = turn();
    await flush();
    const stream = t.streams[0];
    expect(stream?.request.url).toBe("https://ref.supabase.co/functions/v1/chat-send");
    expect(stream?.request.headers.Accept).toBe("text/event-stream");
    const body = JSON.parse(stream?.request.body ?? "null") as unknown;
    expect(missionTurnRequestSchema.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({ conversation_id: conversation, input_mode: "voice" });
    stream?.handlers.onEvent({ event: "mission", id: "1", data: "{}" }, 1);
    stream?.handlers.onEnd("complete", null);
    expect(t.events).toEqual([["mission", "{}"]]);
    expect(t.ends()).toBe(1);
  });

  test("스트림 전 거절(HTTP 오류)은 error 이벤트 하나로, 연결 끊김은 onEnd만", async () => {
    const rejected = turn();
    await flush();
    rejected.streams[0]?.handlers.onEnd("http-error", JSON.stringify({ error: "mission_ended" }));
    expect(rejected.events).toEqual([
      ["error", JSON.stringify({ code: "mission_ended", retryable: false })],
    ]);
    expect(rejected.ends()).toBe(1);
    const dropped = turn();
    await flush();
    dropped.streams[0]?.handlers.onEnd("network", null);
    expect([dropped.events, dropped.ends()]).toEqual([[], 1]);
  });

  test("끊기 — 스트림을 닫고 onEnd는 한 번", async () => {
    const t = turn();
    await flush();
    t.cancel();
    expect(t.streams[0]?.cancelled).toBe(true);
    const early = turn();
    early.cancel();
    await flush();
    expect([early.streams.length, early.ends()]).toEqual([0, 1]);
  });
});
