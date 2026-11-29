import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@lynx-js/react/testing-library";

import type { AnalyticsEvent } from "../../lib/analytics.contract";
import { chatFeedbackTestIds as fb } from "./chat-feedback.contract";
import { createFixtureChatSource } from "./chat-fixture-source";
import { fakeTimers } from "./chat-fixture-timers.test-support";
import { CHAT_PLACEHOLDERS } from "./chat-placeholders";
import type { ChatRemote, RemoteTurnHandlers } from "./chat-remote.contract";
import { clearBackHandlers, mountChat, tapButtonIn } from "./chat-ui.test-support";
import { companionSeed } from "./companion-roster";
import { messengerChatTestIds as ids } from "./messenger-chat.contract";
import { myMessageTestIds as mine } from "./my-message.contract";
import { createTrialStore } from "./trial-store";

// `ui` 계층(RS-UI1 ~ UI5): 서버 모드 방의 고친 문장 다시 보내기(ADR-0129 개정 2026-11-30 — 리뷰 W6 풀림) — 단추 · 요청 · 이벤트 ·
// 연타 · 엽전 부족 · 409.

const U1 = "11111111-1111-4111-8111-111111111111";
const A1 = "22222222-2222-4222-8222-222222222222";
const OLD = "저 커피 좋아해요";
const FIXED = "저는 커피를 좋아해요";
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  clearBackHandlers();
});

function serverRoom(actionReply = false) {
  const turns: { request: Parameters<ChatRemote["openTurn"]>[0]; handlers: RemoteTurnHandlers }[] =
    [];
  const remote: ChatRemote = {
    loadHistory: async () => ({
      messages: [
        { id: U1, at: 1, kind: "text", from: "me", text: { ko: OLD, en: "" } },
        {
          id: `${A1}#0`,
          at: 2,
          kind: "text",
          from: "them",
          text: { ko: "그래요?", en: "Really?" },
        },
        ...(actionReply
          ? [
              { id: `${A1}#1`, at: 2, kind: "action" as const, text: { ko: "(웃으며)", en: "" } },
              {
                id: `${A1}#2`,
                at: 2,
                kind: "text" as const,
                from: "them" as const,
                text: { ko: "저도 좋아해요", en: "" },
              },
            ]
          : []),
      ],
      corrections: {
        [U1]: {
          kind: "correction",
          corrected: FIXED,
          changes: [],
          items: [{ original: "저", corrected: "저는", reason: "topic" }],
          better: null,
          meaning: null,
        },
      },
      ideas: null,
    }),
    greet: async () => null,
    openTurn: (request, handlers) => {
      turns.push({ request, handlers });
      return { cancel: () => undefined };
    },
  };
  const source = createFixtureChatSource({
    imageUrlOf: () => null,
    seed: { ...companionSeed(), birthYear: { kind: "set", year: 2000 } },
    timers: fakeTimers(),
    remote,
  });
  return { source, turns };
}

async function openWithCard(actionReply = false) {
  const server = serverRoom(actionReply);
  const events: AnalyticsEvent[] = [];
  mountChat({
    source: server.source,
    roomId: "duksu",
    tier: "free",
    trial: createTrialStore(5),
    eventSink: (event) => events.push(event),
  });
  await flush();
  fireEvent.tap(screen.getByTestId(mine.toolFix), { eventType: "catchEvent" });
  await new Promise((resolve) => setTimeout(resolve, CHAT_PLACEHOLDERS.timing.correctionMs + 50));
  const named = (name: string) => events.filter((event) => event.name === name);
  return { ...server, events, named };
}

const logText = () => screen.getByTestId(ids.log).textContent ?? "";

describe("서버 방 다시 보내기", () => {
  test("RS-UI1 답이 온 마지막 내 글 카드에 다시 보내기가 서고, 누르면 replaces_message_id로 보내며 옛 턴이 빠진다", async () => {
    const { turns, named } = await openWithCard();
    expect(screen.getByTestId(fb.resend)).toBeTruthy();
    tapButtonIn(fb.resend);
    await flush();
    expect(turns).toHaveLength(1);
    expect(turns[0]?.request).toMatchObject({ text: FIXED, replacesMessageId: U1 });
    expect(logText()).not.toContain(OLD);
    expect(logText()).not.toContain("그래요?");
    expect(logText()).toContain(FIXED);
    expect(named("chat_correction_resend_tapped")).toEqual([
      expect.objectContaining({ surface: "chat", characterId: "duksu", kind: "correction" }),
    ]);
    expect(named("chat_message_sent")).toHaveLength(1);
    // 이름 · 글은 싣지 않는다.
    expect(JSON.stringify(named("chat_correction_resend_tapped"))).not.toContain(FIXED);
  });

  test("RS-UI6 답에 지문(action)이 섞여 있어도 다시 보내기가 서고, 누르면 지문 줄까지 옛 턴이 빠진다", async () => {
    const { turns } = await openWithCard(true);
    expect(screen.getByTestId(fb.resend)).toBeTruthy();
    tapButtonIn(fb.resend);
    await flush();
    expect(turns).toHaveLength(1);
    expect(turns[0]?.request).toMatchObject({ text: FIXED, replacesMessageId: U1 });
    const text = logText();
    expect(text).not.toContain("그래요?");
    expect(text).not.toContain("(웃으며)");
    expect(text).not.toContain("저도 좋아해요");
    expect(text).toContain(FIXED);
  });

  test("RS-UI2 같은 렌더 안에서 두 번 눌러도 관문 · 턴 · 이벤트는 한 번", async () => {
    const { turns, named } = await openWithCard();
    const button = screen.getByTestId(fb.resend);
    tapButtonIn(fb.resend);
    if (button.isConnected) fireEvent.tap(button, {});
    await flush();
    expect(turns).toHaveLength(1);
    expect(named("chat_message_sent")).toHaveLength(1);
    expect(named("chat_correction_resend_tapped")).toHaveLength(1);
  });

  test("RS-UI3 다시 보낸 뒤 답을 기다리는 동안에는 단추가 없다", async () => {
    await openWithCard();
    tapButtonIn(fb.resend);
    await flush();
    expect(screen.queryByTestId(fb.resend)).toBeNull();
  });

  test("RS-UI4 엽전 부족(402)이면 옛 턴이 돌아오고 고친 글 아래 회색 줄이 선다", async () => {
    const { turns } = await openWithCard();
    tapButtonIn(fb.resend);
    await flush();
    turns[0]?.handlers.onEnd("http-error", JSON.stringify({ error: "insufficient_credits" }));
    await flush();
    const text = logText();
    expect(text).toContain(OLD);
    expect(text).toContain("그래요?");
    expect(text.indexOf(OLD)).toBeLessThan(text.indexOf(FIXED));
    expect(screen.queryAllByTestId(ids.unsent)).toHaveLength(0);
  });

  test("RS-UI5 409 not_latest_message면 기록대로 옛 턴이 돌아오고 고친 글은 Not sent로 남는다", async () => {
    const { turns } = await openWithCard();
    tapButtonIn(fb.resend);
    await flush();
    turns[0]?.handlers.onEnd("http-error", JSON.stringify({ error: "not_latest_message" }));
    await flush();
    await flush();
    expect(logText()).toContain(OLD);
    expect(screen.getAllByTestId(ids.unsent).length).toBeGreaterThan(0);
  });
});
