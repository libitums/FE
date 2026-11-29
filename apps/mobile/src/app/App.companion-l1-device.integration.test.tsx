import { act, fireEvent, screen, within } from "@lynx-js/react/testing-library";
import { afterEach, expect, test, vi } from "vitest";

import { memoryUnlockStore } from "../screens/messenger-chat/chat-local-stores";
import type { ChatRemote } from "../screens/messenger-chat/chat-remote.contract";
import { App } from "./App";
import {
  messengerChatSource,
  resetMessengerChatSourceForTests,
  setMessengerChatRemote,
  setMessengerChatStoresForTests,
} from "./messenger-chat-wiring";
import { openTab, renderTesterApp } from "./test-helpers/messenger-chat-app";
import { legacyPassedSeed } from "./test-helpers/progress-seed";
import { contentSyncEventName } from "./use-episode-content-refresh";

// `integration` 계층(L1-I1 · L1-I2, QA R-1 2026-11-28): 서버 프로필 `l1`은 계정에 하나라 다른 기기가 마지막으로 고른 언어로
// 바뀌어 있을 수 있다. 실제 App 트리 · 서버 모드 출처에서, 앱이 앞으로 올 때(호스트 `contentSyncOpportunity`)와 방에 들어갈 때
// 이 기기 화면 언어로 다시 맞춘다(같은 언어여도 — 서버 값과 같으면 원격이 쓰지 않는다). 대역은 경계(`ChatRemote`)뿐.

const flush = () =>
  act(async () => {
    for (let i = 0; i < 8; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  });

afterEach(() => {
  setMessengerChatRemote(null);
  resetMessengerChatSourceForTests();
});

async function boot() {
  const syncL1 = vi.fn<(l1: string) => Promise<boolean>>(async () => true);
  const remote: ChatRemote = {
    loadHistory: async () => ({ messages: [], corrections: {}, ideas: null }),
    greet: async () => null,
    openTurn: () => ({ cancel: () => undefined }),
    profile: { load: async () => ({ birthYear: 2000 }), saveBirthYear: async () => true, syncL1 },
  };
  resetMessengerChatSourceForTests();
  setMessengerChatStoresForTests({
    unlock: memoryUnlockStore(["mina"]),
    now: () => Date.now(),
    tier: "free",
  });
  setMessengerChatRemote(() => remote);
  await renderTesterApp(<App progressSeed={legacyPassedSeed} />);
  const source = messengerChatSource((path) => path);
  source.setBirthYear(2000);
  await flush();
  const languages = () => syncL1.mock.calls.map(([l1]) => l1);
  return { languages, source };
}

test("L1-I1 앱이 앞으로 오면 같은 화면 언어도 서버 l1에 다시 맞춘다", async () => {
  const { languages } = await boot();
  const first = languages();
  expect(first.length).toBeGreaterThanOrEqual(1);
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit(contentSyncEventName, []);
  });
  await flush();
  expect(languages()).toEqual([...first, first[0]]);
});

test("L1-I2 방에 들어가면 서버 l1을 다시 맞춘다", async () => {
  const { languages, source } = await boot();
  openTab("messenger");
  await flush();
  const before = languages();
  const roomId = source.snapshot().rooms.find((room) => room.counterpart.id === "mina")?.roomId;
  if (roomId === undefined) throw new Error("미나 방 없음");
  act(() => {
    fireEvent.tap(
      within(screen.getByTestId("messenger-list-list")).getByTestId(`messenger-list-row-${roomId}`),
      {},
    );
  });
  await flush();
  expect(languages()).toEqual([...before, before[0]]);
});
