import { expect, test, vi } from "vitest";

import { fakeTimers } from "./chat-fixture-timers.test-support";
import { createFixtureChatSource } from "./chat-fixture-source";
import { guestCompanionSeed } from "./companion-roster";

// `unit` 계층(L1-U8, QA R-1): 출처는 열린 방에 들어갈 때마다 `onRoomOpen`으로 알린다 — 결선이 그때 학습자 언어(서버 l1)를
// 이 기기 화면 언어로 다시 맞춘다. 잠긴 · 없는 방은 알리지 않는다.

test("L1-U8 방에 들어갈 때마다 알리고, 없는 방은 알리지 않는다", () => {
  const onRoomOpen = vi.fn<(roomId: string) => void>();
  const source = createFixtureChatSource({
    imageUrlOf: (path) => `url:${path}`,
    seed: guestCompanionSeed(),
    now: () => 1_800_000_000_000,
    timers: fakeTimers(),
    unlocked: [],
    onRoomOpen,
  });
  source.openRoom("duksu");
  source.closeRoom("duksu");
  source.openRoom("duksu");
  source.openRoom("nobody");
  expect(onRoomOpen.mock.calls).toEqual([["duksu"], ["duksu"]]);
});
