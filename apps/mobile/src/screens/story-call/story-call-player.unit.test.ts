import { expect, test } from "vitest";

import {
  initialStoryCallPlayer,
  storyCallHoldRunning,
  storyCallPlayerReducer,
  storyCallVoiceOn,
  type StoryCallPlayerAction,
  type StoryCallPlayerState,
} from "./story-call-player";

// `unit` 계층: 전화 막간의 진행 상태(QA I6-1 · I6-2) — 시간 · 소리 둘 다 끝나야 저절로 넘어가고, 탭 · 이전 · 멈춤 ·
// 소리 끄기 · 끊기가 바로 옮긴다. 줄은 셋이고 1 · 3째 줄에만 소리가 있습니다.

const reduce = storyCallPlayerReducer(3, (line) => line !== 2);
const run = (...actions: StoryCallPlayerAction[]): StoryCallPlayerState =>
  actions.reduce(reduce, initialStoryCallPlayer);
const answered = (...actions: StoryCallPlayerAction[]) => run({ type: "answer" }, ...actions);
const at = (state: StoryCallPlayerState) => `${state.phase}:${state.shown}`;

test("SP1. Answer 뒤 Connecting(0) — 시간이 지나면 첫 줄, 소리 줄은 시간이 지나도 소리가 끝나야 넘어간다", () => {
  expect(at(run())).toBe("incoming:0");
  expect(at(answered())).toBe("active:0");
  const first = answered({ type: "holdElapsed" });
  expect(at(first)).toBe("active:1");
  expect(first.heard).toBe(false);
  expect(at(reduce(first, { type: "holdElapsed" }))).toBe("active:1");
  expect(
    at(answered({ type: "holdElapsed" }, { type: "holdElapsed" }, { type: "voiceFinished" })),
  ).toBe("active:2");
  // 소리가 먼저 끝나도 머무는 시간은 채웁니다.
  expect(at(answered({ type: "holdElapsed" }, { type: "voiceFinished" }))).toBe("active:1");
});

test("SP2. 소리 없는 줄은 시간만으로 넘어가고, 마지막 줄 뒤에는 끊김이다", () => {
  const second = answered({ type: "holdElapsed" }, { type: "next" });
  expect(at(second)).toBe("active:2");
  expect(second.heard).toBe(true);
  expect(at(reduce(second, { type: "holdElapsed" }))).toBe("active:3");
  expect(at(answered({ type: "next" }, { type: "next" }, { type: "next" }, { type: "next" }))).toBe(
    "ended:3",
  );
});

test("SP3. 탭(next)은 시간 · 소리를 기다리지 않고, 이전은 한 줄 앞(첫 줄이면 첫 줄을 다시) — 같은 줄도 소리를 새로 튼다", () => {
  const second = answered({ type: "next" }, { type: "next" });
  expect(at(second)).toBe("active:2");
  const back = reduce(second, { type: "previous" });
  expect(at(back)).toBe("active:1");
  expect(back.held).toBe(false);
  expect(back.heard).toBe(false);
  const again = reduce(back, { type: "previous" });
  expect(at(again)).toBe("active:1");
  expect(again.take).toBeGreaterThan(back.take);
});

test("SP4. 멈추면 시간 · 소리가 끝나도 넘어가지 않고 시계 · 소리도 서며, 이어 가면 그 줄을 처음부터 다시 센다", () => {
  const paused = answered({ type: "next" }, { type: "togglePause" });
  expect(storyCallHoldRunning(paused)).toBe(false);
  expect(storyCallVoiceOn(paused)).toBe(false);
  expect(at(reduce(reduce(paused, { type: "holdElapsed" }), { type: "voiceFinished" }))).toBe(
    "active:1",
  );
  const resumed = reduce(paused, { type: "togglePause" });
  expect(resumed.paused).toBe(false);
  expect(at(resumed)).toBe("active:1");
  expect(resumed.take).toBeGreaterThan(paused.take);
  expect(storyCallHoldRunning(resumed)).toBe(true);
  expect(storyCallVoiceOn(resumed)).toBe(true);
  // 멈춘 채 탭으로 넘기면 멈춤은 그대로입니다.
  expect(reduce(paused, { type: "next" }).paused).toBe(true);
});

test("SP5. 소리를 끄면 소리를 기다리지 않고, 다시 켜면 지금 줄을 처음부터 들려 주며 그 소리를 기다린다", () => {
  const waiting = answered({ type: "next" }, { type: "holdElapsed" });
  expect(at(waiting)).toBe("active:1");
  const muted = reduce(waiting, { type: "toggleMute" });
  expect(muted.muted).toBe(true);
  expect(storyCallVoiceOn(muted)).toBe(false);
  expect(at(muted)).toBe("active:2");
  // 끈 채로 소리 줄에 서면 시간만으로 넘어갑니다.
  const third = reduce(muted, { type: "next" });
  expect(third.heard).toBe(true);
  const unmuted = reduce(third, { type: "toggleMute" });
  expect(unmuted.muted).toBe(false);
  expect(unmuted.heard).toBe(false);
  expect(unmuted.take).toBeGreaterThan(third.take);
});

test("SP6. 끊기는 어느 줄에서든 끊김으로 가고, 끊긴 뒤 · 받기 전에는 다른 동작이 없다", () => {
  expect(at(answered({ type: "next" }, { type: "end" }))).toBe("ended:1");
  expect(at(answered({ type: "togglePause" }, { type: "end" }))).toBe("ended:0");
  const ended = answered({ type: "end" });
  for (const type of ["next", "previous", "togglePause", "toggleMute", "holdElapsed"] as const) {
    expect(reduce(ended, { type })).toBe(ended);
    expect(reduce(initialStoryCallPlayer, { type })).toBe(initialStoryCallPlayer);
  }
});

test("SP7. 연결 중(0)에 멈췄다 이어 가면 연결 중 그대로이고 연결 시간을 새로 센다", () => {
  const resumed = answered({ type: "togglePause" }, { type: "togglePause" });
  expect(at(resumed)).toBe("active:0");
  expect(storyCallHoldRunning(resumed)).toBe(true);
  expect(at(reduce(resumed, { type: "holdElapsed" }))).toBe("active:1");
});
