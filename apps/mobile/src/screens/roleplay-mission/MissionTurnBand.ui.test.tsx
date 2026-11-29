import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@lynx-js/react/testing-library";
import { MotionProvider } from "@libitums/ui-lynx/motion";

import { MissionTalkScreen } from "./MissionTalkScreen";
import {
  A1,
  U1,
  cafeCard,
  event,
  id,
  insets,
  maybe,
  sessionAfter,
  settle,
  startedActions,
  voicePorts,
} from "./mission-ui.test-support";
import type { MissionSessionState } from "./roleplay-mission.contract";

// `ui` 계층(MTB-UI1 ~): 차례 띠(시안 C, 사용자 결정 2026-11-30) — 단추 줄 위 띠의 세 상태(내 차례 · 상대가 말하는 중 · 생각하는 중)와
// 마지막 턴, 칸 막대, 마이크 잠금(상대 재생 중 · 답 기다리는 중 — 힌트 · 다시 듣기는 열림)과 풀림(재생 끝 · 사용자가 멈춤 · 자동 재생 끔),
// 내 차례로 바뀔 때 한 번 낭독, HUD 턴 알약 없음, 줄인 동작이면 빛 · 물결 멈춤.

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** 저장소(자동 재생 켬/끔)와 낭독을 함께 흉내 냅니다 — `NativeModules` 하나에 둘 다 둡니다. */
function stubHost(initial: Record<string, string> = {}): string[] {
  const store = new Map(Object.entries(initial));
  const announced: string[] = [];
  vi.stubGlobal("NativeModules", {
    StorageModule: {
      get: (key: string) => store.get(key) ?? null,
      set: (key: string, value: string) => void store.set(key, value),
      remove: (key: string) => void store.delete(key),
    },
    LynxAccessibilityModule: {
      accessibilityAnnounce: (args: { content: string }) => announced.push(args.content),
    },
  });
  return announced;
}

/** 재생 끝 알림을 손으로 흘려보내는 가짜 기기. */
function controlledVoice() {
  const tasks: (() => void)[] = [];
  const voice = voicePorts({ device: { schedule: (task) => void tasks.push(task) } });
  const finish = () =>
    act(() => {
      for (const task of tasks.splice(0)) task();
    });
  return { voice, finish };
}

function mount(
  state: MissionSessionState,
  voice: ReturnType<typeof voicePorts>,
  motion: "standard" | "reduced" = "standard",
) {
  const screen = (next: MissionSessionState) => (
    <MotionProvider motion={motion}>
      <MissionTalkScreen
        insets={insets}
        card={cafeCard}
        state={next}
        onSend={() => undefined}
        onHint={() => undefined}
        onDismissHint={() => undefined}
        onQuit={() => undefined}
        onKeepGoing={() => undefined}
        onFinish={() => undefined}
        voice={voice}
      />
    </MotionProvider>
  );
  const view = render(screen(state));
  return { rerender: (next: MissionSessionState) => view.rerender(screen(next)) };
}

const talking = sessionAfter(startedActions);
const sent = sessionAfter([
  ...startedActions,
  { type: "send", text: "아메리카노 주세요", inputMode: "voice" },
]);
const replied = sessionAfter([
  ...startedActions,
  { type: "send", text: "아메리카노 주세요", inputMode: "voice" },
  event("start", { userMessageId: U1, assistantMessageId: A1 }),
  event("delta", { segment: 0, kind: "speech", text: "네, 아메리카노요." }),
  event("mission", { goals: [{ id: "order", done: true }], turnsLeft: 9, ended: null }),
  event("done", { assistantMessageId: A1, creditsSpent: 0, balance: null }),
]);

const locked = (testId: string) => expect(id(testId)).toHaveAttribute("data-enabled", "false");
const open = (testId: string) => expect(id(testId)).toHaveAttribute("data-enabled", "true");

test("MTB-UI1 진입 대사를 재생하는 동안 띠는 「카페 직원 is talking…」, 마이크 · Type은 잠기고 힌트 · 다시 듣기는 열린다", async () => {
  stubHost();
  const { voice } = controlledVoice();
  mount(talking, voice);
  await settle();
  const band = id("roleplay-mission-turn-band");
  expect(band).toHaveAttribute("data-speaker", "talking");
  expect(id("roleplay-mission-turn-band-text")).toHaveTextContent("카페 직원 is talking…");
  expect(id("roleplay-mission-turn-band-text")).toHaveAttribute(
    "accessibility-label",
    "카페 직원 is talking",
  );
  locked("roleplay-mission-mic");
  expect(id("roleplay-mission-mic")).toHaveAttribute("accessibility-traits", "disabled");
  locked("roleplay-mission-type-button");
  open("roleplay-mission-hint-button");
  expect(id("roleplay-mission-subtitle")).toHaveAttribute("data-speaking", "true");
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await settle();
  expect(voice.device.recording()).toBe(false);
});

test("MTB-UI2 재생이 끝나면 내 차례 — 「Your turn」 · 「10 left」 · 칸 10개, 마이크가 열리고 한 번 낭독한다", async () => {
  const announced = stubHost();
  const { voice, finish } = controlledVoice();
  mount(talking, voice);
  await settle();
  expect(announced.filter((line) => line.startsWith("Your turn"))).toEqual([]);
  finish();
  await settle();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "mine");
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-last", "false");
  expect(id("roleplay-mission-turn-band-text")).toHaveTextContent("Your turn");
  const count = id("roleplay-mission-turn-band-count");
  expect(count).toHaveTextContent("10 left");
  expect(count).toHaveAttribute("accessibility-label", "10 turns left");
  const cells = id("roleplay-mission-turn-band-cells");
  expect(cells).toHaveAttribute("data-total", "10");
  expect(cells).toHaveAttribute("data-filled", "10");
  open("roleplay-mission-mic");
  expect(id("roleplay-mission-mic")).toHaveAttribute("data-glow", "true");
  expect(id("roleplay-mission-mic")).toHaveAttribute("accessibility-label", "Speak, 10 turns left");
  expect(id("roleplay-mission-subtitle")).toHaveAttribute("data-speaking", "false");
  expect(announced.filter((line) => line.startsWith("Your turn"))).toEqual([
    "Your turn. 10 turns left.",
  ]);
  // 상대 말 낭독(자막) 뒤에 차례 낭독.
  const theirs = announced.findIndex((line) => line.startsWith("카페 직원:"));
  expect(theirs).toBeGreaterThanOrEqual(0);
  expect(announced.indexOf("Your turn. 10 turns left.")).toBeGreaterThan(theirs);
});

test("MTB-UI3 재생 중 다시 듣기를 누르면 재생이 멈추고 마이크가 풀린다", async () => {
  stubHost();
  const { voice } = controlledVoice();
  mount(talking, voice);
  await settle();
  locked("roleplay-mission-mic");
  const stops = voice.device.stops();
  fireEvent.tap(id("roleplay-mission-subtitle-replay"), {});
  await settle();
  expect(voice.device.stops()).toBeGreaterThan(stops);
  expect(id("roleplay-mission-subtitle-replay")).toHaveAttribute("data-play", "idle");
  open("roleplay-mission-mic");
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "mine");
});

test("MTB-UI4 답을 기다리는 동안 「카페 직원 is thinking…」(남은 수는 서버가 턴을 셀 때 준다), 마이크 · Type 잠김 · 힌트 열림", async () => {
  stubHost({ "libitum.roleplay-mission.autoplay": "off" });
  const { voice } = controlledVoice();
  mount(sent, voice);
  await settle();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "thinking");
  expect(id("roleplay-mission-turn-band-text")).toHaveTextContent("카페 직원 is thinking…");
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("10 left");
  locked("roleplay-mission-mic");
  locked("roleplay-mission-type-button");
  open("roleplay-mission-hint-button");
  expect(id("roleplay-mission-mic")).toHaveAttribute("data-glow", "false");
});

test("MTB-UI5 자동 재생을 꺼 두었으면 답이 도착하는 순간 마이크가 풀린다", async () => {
  const announced = stubHost({ "libitum.roleplay-mission.autoplay": "off" });
  const { voice } = controlledVoice();
  const { rerender } = mount(sent, voice);
  await settle();
  locked("roleplay-mission-mic");
  rerender(replied);
  await settle();
  expect(voice.device.played).toEqual([]);
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "mine");
  open("roleplay-mission-mic");
  expect(announced).toContain("Your turn. 9 turns left.");
});

test("MTB-UI6 자동 재생이 켜져 있으면 답이 와도 재생이 끝날 때까지 잠겨 있다", async () => {
  stubHost();
  const { voice, finish } = controlledVoice();
  const { rerender } = mount(sent, voice);
  await settle();
  finish();
  rerender(replied);
  await settle();
  expect(voice.device.played[voice.device.played.length - 1]).toBe(`fake://tts/${A1}`);
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "talking");
  locked("roleplay-mission-mic");
  finish();
  await settle();
  open("roleplay-mission-mic");
});

test("MTB-UI7 남은 턴이 1이면 「Your last turn」 · 경고 색 표시 · 마이크 낭독 「Speak, last turn」 · 낭독 「Your turn. Last turn.」", async () => {
  const announced = stubHost({ "libitum.roleplay-mission.autoplay": "off" });
  const { voice } = controlledVoice();
  mount({ ...talking, turnsLeft: 1 }, voice);
  await settle();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-last", "true");
  expect(id("roleplay-mission-turn-band-text")).toHaveTextContent("Your last turn");
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("1 left");
  expect(id("roleplay-mission-turn-band-count")).toHaveAttribute(
    "accessibility-label",
    "1 turn left",
  );
  expect(id("roleplay-mission-mic")).toHaveAttribute("accessibility-label", "Speak, last turn");
  expect(announced).toContain("Your turn. Last turn.");
});

test("MTB-UI8 턴 상한이 10을 넘으면 칸 막대 없이 남은 수 글만, HUD에는 턴 알약이 없다", async () => {
  stubHost({ "libitum.roleplay-mission.autoplay": "off" });
  const { voice } = controlledVoice();
  mount({ ...talking, turnLimit: 12, turnsLeft: 12 }, voice);
  await settle();
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("12 left");
  expect(maybe("roleplay-mission-turn-band-cells")).not.toBeInTheDocument();
  expect(maybe("roleplay-mission-turns-left")).not.toBeInTheDocument();
});

test("MTB-UI9 줄인 동작이면 띠 · 마이크에 움직임이 없다(빛 · 물결 멈춤)", async () => {
  stubHost();
  const { voice, finish } = controlledVoice();
  mount(talking, voice, "reduced");
  await settle();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-motion", "reduced");
  expect(maybe("roleplay-mission-turn-band-wave")).not.toBeInTheDocument();
  finish();
  await settle();
  expect(id("roleplay-mission-mic")).toHaveAttribute("data-glow", "true");
  expect(maybe("roleplay-mission-mic-pulse")).not.toBeInTheDocument();
  cleanup();
  const standard = controlledVoice();
  mount(talking, standard.voice);
  await settle();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-motion", "standard");
  expect(id("roleplay-mission-turn-band-wave")).toBeInTheDocument();
  standard.finish();
  await settle();
  expect(id("roleplay-mission-mic-pulse")).toBeInTheDocument();
});

test("MTB-UI10 판이 끝나면 띠가 사라지고 「Out of turns」 알약이 남는다", async () => {
  stubHost({ "libitum.roleplay-mission.autoplay": "off" });
  const { voice } = controlledVoice();
  mount({ ...talking, phase: "ended", turnsLeft: 0, endReason: "turn_limit" }, voice);
  await settle();
  expect(maybe("roleplay-mission-turn-band")).not.toBeInTheDocument();
  expect(id("roleplay-mission-status")).toHaveTextContent("Out of turns");
});
