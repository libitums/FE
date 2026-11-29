import { describe, expect, test, vi } from "vitest";

import type { ChatCorrection, ChatResendSettled } from "./chat-feedback.contract";
import { createFixtureChatSource } from "./chat-fixture-source";
import { fakeTimers } from "./chat-fixture-timers.test-support";
import type { ChatRemote, RemoteHistory, RemoteTurnHandlers } from "./chat-remote.contract";
import { companionSeed } from "./companion-roster";

// `integration` 계층(RS-I1 ~ I7): 서버 방의 고친 문장 다시 보내기(ADR-0129 개정 2026-11-30) — 가짜 원격으로 `replaces_message_id` 요청 ·
// 응답 스트림 · 옛 턴 숨김 · 409 · 엽전 부족 · 끊김 · 연타.

const U1 = "11111111-1111-4111-8111-111111111111";
const A1 = "22222222-2222-4222-8222-222222222222";
const U2 = "33333333-3333-4333-8333-333333333333";
const A2 = "44444444-4444-4444-8444-444444444444";
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const card: ChatCorrection = {
  kind: "correction",
  corrected: "저는 커피를 좋아해요",
  changes: [],
  items: [{ original: "저", corrected: "저는", reason: "topic" }],
  better: null,
  meaning: null,
};

const oldTurn: RemoteHistory = {
  messages: [
    { id: U1, at: 1, kind: "text", from: "me", text: { ko: "저 커피 좋아해요", en: "" } },
    { id: `${A1}#0`, at: 2, kind: "text", from: "them", text: { ko: "그래요?", en: "Really?" } },
  ],
  corrections: { [U1]: card },
  ideas: null,
};

async function setup(history: RemoteHistory = oldTurn) {
  const turns: { request: Parameters<ChatRemote["openTurn"]>[0]; handlers: RemoteTurnHandlers }[] =
    [];
  let served: RemoteHistory | null = history;
  const remote: ChatRemote = {
    loadHistory: vi.fn(async () => served),
    greet: vi.fn(async () => null),
    openTurn: (request, handlers) => {
      turns.push({ request, handlers });
      return { cancel: () => undefined };
    },
  };
  const settled: ChatResendSettled[] = [];
  const source = createFixtureChatSource({
    imageUrlOf: () => null,
    seed: companionSeed(),
    now: () => 1_000,
    timers: fakeTimers(),
    remote,
    mediaHooks: { onResendSettled: (value) => settled.push(value) },
  });
  source.openRoom("duksu");
  await flush();
  const emit = (name: string, data: unknown) =>
    turns.at(-1)?.handlers.onEvent(name, JSON.stringify(data));
  const serve = (next: RemoteHistory | null) => {
    served = next;
  };
  const thread = () => source.thread("duksu");
  const ids = () => thread()?.messages.map((m) => m.id) ?? [];
  return { source, remote, turns, emit, settled, serve, thread, ids };
}

describe("RS-I 서버 다시 보내기", () => {
  test("RS-I1 성공: replaces_message_id로 고친 글을 보내고 옛 턴을 빼며, 새 글의 교정 · Chat words가 붙는다", async () => {
    const { source, turns, emit, settled, thread, ids } = await setup();
    source.rateMessage("duksu", `${A1}#0`, { value: "up" });
    source.resendCorrected("duksu", U1);
    expect(turns).toHaveLength(1);
    expect(turns[0]?.request).toMatchObject({
      characterId: "duksu",
      text: "저는 커피를 좋아해요",
      replacesMessageId: U1,
    });
    expect(ids()).toHaveLength(1);
    expect(thread()?.messages[0]).toMatchObject({
      from: "me",
      text: { ko: "저는 커피를 좋아해요" },
    });
    expect(thread()?.notes[U1]).toBeUndefined();
    expect(thread()?.ratings[`${A1}#0`]).toBeUndefined();
    expect(thread()?.awaitingReply).toBe(true);

    emit("start", { userMessageId: U2, assistantMessageId: A2 });
    emit("delta", { segment: 0, kind: "speech", text: "좋아요!" });
    emit("correction", {
      userMessageId: U2,
      status: "ok",
      kind: "better",
      original: "저는 커피를 좋아해요",
      corrected: "저는 커피를 좋아해요",
      items: [],
      better: {
        text: "저는 커피를 정말 좋아해요",
        meaning: "I really like coffee",
        explanation: "",
      },
      meaning: null,
      chatWords: { counted: [{ id: "voca:coffee", surface: "커피" }], pending: [], weekTotal: 4 },
    });
    emit("done", { assistantMessageId: A2 });
    turns[0]?.handlers.onEnd("complete", null);

    expect(ids()).toEqual([U2, `${A2}#0`]);
    expect(thread()?.notes[U2]?.chatWords).toEqual({
      counted: [{ id: "voca:coffee", surface: "커피" }],
      pending: [],
      weekTotal: 4,
    });
    expect(thread()?.notes[U2]?.correction).toMatchObject({ kind: "available" });
    expect(settled).toEqual([{ characterId: "duksu", outcome: "sent" }]);
  });

  test("RS-I2 연타: 같은 순간 두 번 눌러도 턴은 하나 — 둘째는 옛 글이 이미 빠져 무동작", async () => {
    const { source, turns } = await setup();
    source.resendCorrected("duksu", U1);
    source.resendCorrected("duksu", U1);
    expect(turns).toHaveLength(1);
  });

  test("RS-I3 409 not_latest_message: 기록을 다시 읽어 옛 턴을 되살리고, 고친 글은 Not sent — 다시 보내면 보통 글로", async () => {
    const { source, turns, settled, ids, thread } = await setup();
    source.resendCorrected("duksu", U1);
    const localId = ids()[0] as string;
    turns[0]?.handlers.onEnd(
      "http-error",
      JSON.stringify({ error: "not_latest_message", retryable: false }),
    );
    await flush();
    expect(ids()).toEqual([U1, `${A1}#0`, localId]);
    expect(thread()?.server?.unsent).toEqual([localId]);
    expect(thread()?.notes[U1]?.correction).toMatchObject({ kind: "available" });
    expect(settled).toEqual([{ characterId: "duksu", outcome: "not_latest" }]);

    source.server?.resend("duksu", localId);
    expect(turns).toHaveLength(2);
    expect(turns[1]?.request.replacesMessageId).toBeUndefined();
    expect(turns[1]?.request.clientMessageId).toBe(turns[0]?.request.clientMessageId);
  });

  test("RS-I4 엽전 부족(402): 옛 턴을 바로 되돌리고(평가 · 교정 포함) 고친 글 아래 회색 줄", async () => {
    const { source, turns, settled, ids, thread } = await setup();
    source.rateMessage("duksu", `${A1}#0`, { value: "up" });
    source.resendCorrected("duksu", U1);
    const localId = ids()[0] as string;
    turns[0]?.handlers.onEnd("http-error", JSON.stringify({ error: "insufficient_credits" }));
    expect(ids()).toEqual([U1, `${A1}#0`, localId, `${localId}~failed`]);
    expect(thread()?.messages.at(-1)).toMatchObject({ kind: "notice", notice: "no-credits" });
    expect(thread()?.ratings[`${A1}#0`]).toEqual({ value: "up" });
    expect(thread()?.notes[U1]?.correction).toMatchObject({ kind: "available" });
    expect(thread()?.awaitingReply).toBe(false);
    expect(settled).toEqual([{ characterId: "duksu", outcome: "no_coins" }]);
  });

  test("RS-I5 사전 오류(rate_limited): 옛 턴을 되돌리고 고친 글은 Not sent — 다시 보내면 같은 멱등 id로 다시 바꾸고, start에 옛 턴이 빠진다", async () => {
    const { source, turns, emit, settled, ids } = await setup();
    source.resendCorrected("duksu", U1);
    const localId = ids()[0] as string;
    turns[0]?.handlers.onEnd("http-error", JSON.stringify({ error: "rate_limited" }));
    expect(ids()).toEqual([U1, `${A1}#0`, localId, `${localId}~failed`]);
    expect(settled.at(-1)?.outcome).toBe("not_sent");

    source.server?.resend("duksu", localId);
    expect(turns[1]?.request).toMatchObject({
      replacesMessageId: U1,
      clientMessageId: turns[0]?.request.clientMessageId,
    });
    emit("start", { userMessageId: U2, assistantMessageId: A2 });
    expect(ids()).toEqual([U2]);
    emit("delta", { segment: 0, kind: "speech", text: "네" });
    emit("done", { assistantMessageId: A2 });
    turns[1]?.handlers.onEnd("complete", null);
    expect(ids()).toEqual([U2, `${A2}#0`]);
    expect(settled.at(-1)?.outcome).toBe("sent");
  });

  test("RS-I6 start 전 끊김: 받았는지 몰라 기록을 읽어 맞춘다 — 서버가 옛 턴을 숨겼으면(받음) 옛 턴은 돌아오지 않는다", async () => {
    const { source, turns, serve, settled, ids } = await setup();
    source.resendCorrected("duksu", U1);
    serve({
      messages: [
        {
          id: U2,
          at: 1_000,
          kind: "text",
          from: "me",
          text: { ko: "저는 커피를 좋아해요", en: "" },
        },
        { id: `${A2}#0`, at: 1_001, kind: "text", from: "them", text: { ko: "네", en: "Yes" } },
      ],
      corrections: {},
      ideas: null,
    });
    turns[0]?.handlers.onEnd("network", null);
    await flush();
    expect(ids()).toEqual([U2, `${A2}#0`]);
    expect(settled).toEqual([{ characterId: "duksu", outcome: "not_sent" }]);
  });

  test("RS-I7 끊겨 기록도 못 읽은 채 Not sent로 남은 고친 글을 지우면 옛 턴이 돌아온다", async () => {
    const { source, turns, serve, ids } = await setup();
    source.resendCorrected("duksu", U1);
    const localId = ids()[0] as string;
    serve(null);
    turns[0]?.handlers.onEnd("network", null);
    await flush();
    expect(ids()).toEqual([localId]);
    source.server?.discard("duksu", localId);
    expect(ids()).toEqual([U1, `${A1}#0`]);
  });

  test("RS-I8 교정이 없거나 답을 기다리는 중 · 서버 id가 아닌 글은 무동작", async () => {
    const { source, turns } = await setup({ ...oldTurn, corrections: {} });
    source.resendCorrected("duksu", U1);
    expect(turns).toHaveLength(0);
    source.sendText("duksu", "또");
    const pending = source.thread("duksu")?.messages.at(-1)?.id as string;
    source.resendCorrected("duksu", pending);
    expect(turns).toHaveLength(1);
  });
});
