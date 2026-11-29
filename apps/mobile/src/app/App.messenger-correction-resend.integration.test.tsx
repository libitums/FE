import { act, cleanup, fireEvent, screen, within } from "@lynx-js/react/testing-library";
import { afterEach, expect, test, vi } from "vitest";

import { setTesterAccessActive } from "../lib/tester-access";
import type { EpisodeIntroEvent } from "../screens/episode-intro/episode-intro.contract";
import { memoryUnlockStore } from "../screens/messenger-chat/chat-local-stores";
import { chatFeedbackTestIds as fb } from "../screens/messenger-chat/chat-feedback.contract";
import { CHAT_PLACEHOLDERS } from "../screens/messenger-chat/chat-placeholders";
import type {
  ChatRemote,
  RemoteTurnHandlers,
} from "../screens/messenger-chat/chat-remote.contract";
import { messengerChatTestIds as ids } from "../screens/messenger-chat/messenger-chat.contract";
import { myMessageTestIds as mine } from "../screens/messenger-chat/my-message.contract";
import { App } from "./App";
import {
  messengerChatSource,
  resetMessengerChatSourceForTests,
  setMessengerChatRemote,
  setMessengerChatStoresForTests,
} from "./messenger-chat-wiring";
import { openTab, renderTesterApp, tapButtonIn } from "./test-helpers/messenger-chat-app";
import { legacyPassedSeedWithCoins } from "./test-helpers/progress-seed";

// `integration` 계층(RS-I9 · I10): 서버 방 고친 문장 다시 보내기(ADR-0129 개정 2026-11-30)가 실제 App의 결선(메신저 이벤트 자리 · 출처
// 알림 `onResendSettled` → `chat_correction_resend_completed`)을 지나 한 트리에서 맞물린다. 대역은 경계뿐 — 저장소 · `ChatRemote` 포트.

const U1 = "11111111-1111-4111-8111-111111111111";
const A1 = "22222222-2222-4222-8222-222222222222";
const U2 = "33333333-3333-4333-8333-333333333333";
const A2 = "44444444-4444-4444-8444-444444444444";
const OLD = "저 커피 좋아해요";
const FIXED = "저는 커피를 좋아해요";

let events: EpisodeIntroEvent[] = [];
const named = (name: string) =>
  events.filter((event) => event.name === name) as unknown as Record<string, unknown>[];
const flush = () =>
  act(async () => {
    for (let i = 0; i < 8; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  });

afterEach(() => {
  cleanup();
  setMessengerChatRemote(null);
  setTesterAccessActive(false);
  resetMessengerChatSourceForTests();
  vi.useRealTimers();
});

function serverRemote() {
  const turns: { request: Parameters<ChatRemote["openTurn"]>[0]; handlers: RemoteTurnHandlers }[] =
    [];
  const remote: ChatRemote = {
    loadHistory: async () => ({
      messages: [
        { id: U1, at: 1, kind: "text", from: "me", text: { ko: OLD, en: "" } },
        { id: `${A1}#0`, at: 2, kind: "text", from: "them", text: { ko: "그래요?", en: "" } },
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
    wallet: async () => ({ balance: 40, trialRemaining: 5 }),
  };
  return { remote, turns };
}

async function openRoomAndResend() {
  const server = serverRemote();
  resetMessengerChatSourceForTests();
  setMessengerChatStoresForTests({
    unlock: memoryUnlockStore(["mina"]),
    now: () => Date.now(),
    tier: "free",
  });
  setMessengerChatRemote(() => server.remote);
  events = [];
  await renderTesterApp(
    <App
      progressSeed={legacyPassedSeedWithCoins(40)}
      episodeIntroEventSink={(event) => events.push(event)}
    />,
  );
  openTab("messenger");
  messengerChatSource((path) => path).setBirthYear(2000);
  await flush();
  act(() => {
    fireEvent.tap(
      within(screen.getByTestId("messenger-list-list")).getByTestId("messenger-list-row-mina"),
      {},
    );
  });
  await flush();
  act(() => {
    fireEvent.tap(screen.getByTestId(mine.toolFix), { eventType: "catchEvent" });
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, CHAT_PLACEHOLDERS.timing.correctionMs + 50));
  });
  tapButtonIn(fb.resend);
  await flush();
  return server;
}

test("RS-I9. 서버 방: 카드의 다시 보내기 → replaces_message_id 턴 → 누름 · 보냄 · 결과(sent) 이벤트, 글은 싣지 않는다", async () => {
  const { turns } = await openRoomAndResend();
  expect(turns).toHaveLength(1);
  expect(turns[0]?.request).toMatchObject({ text: FIXED, replacesMessageId: U1 });
  expect(named("chat_correction_resend_tapped")).toEqual([
    expect.objectContaining({ surface: "chat", characterId: "mina", kind: "correction" }),
  ]);
  expect(named("chat_message_sent")).toHaveLength(1);

  act(() => {
    const handlers = turns[0]?.handlers;
    const emit = (name: string, data: unknown) => handlers?.onEvent(name, JSON.stringify(data));
    handlers?.onOpen(200);
    emit("start", { userMessageId: U2, assistantMessageId: A2 });
    emit("delta", { segment: 0, kind: "speech", text: "좋아요!" });
    emit("done", { assistantMessageId: A2, creditsSpent: 0, balance: 40 });
    handlers?.onEnd("complete", null);
  });
  await flush();
  expect(named("chat_correction_resend_completed")).toEqual([
    expect.objectContaining({ surface: "chat", characterId: "mina", outcome: "sent" }),
  ]);
  const log = screen.getByTestId(ids.log).textContent ?? "";
  expect(log).not.toContain(OLD);
  expect(log).toContain(FIXED);
  expect(JSON.stringify(events)).not.toContain(FIXED);
});

test("RS-I10. 서버 방: 409 not_latest_message면 결과 이벤트가 not_latest", async () => {
  const { turns } = await openRoomAndResend();
  act(() => {
    turns[0]?.handlers.onEnd("http-error", JSON.stringify({ error: "not_latest_message" }));
  });
  await flush();
  expect(named("chat_correction_resend_completed")).toEqual([
    expect.objectContaining({ characterId: "mina", outcome: "not_latest" }),
  ]);
});
