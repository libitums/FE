import { act, screen } from "@lynx-js/react/testing-library";
import { expect, test, vi } from "vitest";

import { createFixtureChatSource } from "./chat-fixture-source";
import { fakeTimers } from "./chat-fixture-timers.test-support";
import { memoryBirthYearStore } from "./chat-local-stores";
import type { ChatProfileRemote, ChatRemote } from "./chat-remote.contract";
import { mountChat } from "./chat-ui.test-support";
import { companionSeed } from "./companion-roster";
import { messengerChatTestIds as ids } from "./messenger-chat.contract";

// `integration` 계층(BY-I4, QA I1-10): 서버 모드 출처 + 방 화면. 이 기기에 생년 기록이 없고(다른 기기에서 답함 · 재설치) 서버
// 프로필 응답이 방을 연 뒤에 오면, 이미 뜬 입장 시트가 접히고 방에 남는다 — 답한 사람에게 다시 묻지 않는다(ADR-0125).

test("BY-I4 서버 생년이 방을 연 뒤에 오면 입장 생년 시트가 접히고 방을 나가지 않는다", async () => {
  let answer: (value: { birthYear: number | null }) => void = () => undefined;
  const profile: ChatProfileRemote = {
    load: () =>
      new Promise((resolve) => {
        answer = resolve;
      }),
    saveBirthYear: vi.fn<(year: number) => Promise<boolean>>(async () => true),
  };
  const remote: ChatRemote = {
    loadHistory: async () => ({ messages: [], corrections: {}, ideas: null }),
    greet: async () => null,
    openTurn: () => ({ cancel: () => undefined }),
    profile,
  };
  const source = createFixtureChatSource({
    imageUrlOf: () => null,
    seed: companionSeed(),
    now: () => 1_000,
    timers: fakeTimers(),
    remote,
    birthYearStore: memoryBirthYearStore(),
  });
  const { onExit } = mountChat({ source, roomId: "duksu" });
  expect(screen.getByTestId(ids.birthYearSheet)).toBeTruthy();

  await act(async () => {
    answer({ birthYear: 1996 });
    await Promise.resolve();
  });

  expect(source.snapshot().birthYear).toEqual({ kind: "set", year: 1996 });
  expect(screen.queryByTestId(ids.birthYearSheet)).toBeNull();
  expect(screen.getByTestId(ids.field)).toBeTruthy();
  expect(onExit).not.toHaveBeenCalled();
});
