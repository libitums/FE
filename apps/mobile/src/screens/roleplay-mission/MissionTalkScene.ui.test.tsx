import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@lynx-js/react/testing-library";

import { fakeHeard } from "./mission-fake-rules";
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
  tapButton,
  typeInto,
  voicePorts,
} from "./mission-ui.test-support";
import { GOAL_TOAST_MS } from "./use-goal-toast";
import type {
  MissionCard,
  MissionInputMode,
  MissionSessionState,
} from "./roleplay-mission.contract";

// `ui` 계층(MSC-UI1 ~): 안 A 장면 몰입형의 새 부품 — 목표 토스트(2초 · 낭독), 받아 적은 글 Edit(글로 쓰기 모드 · voice), 접힌 FIX 표,
// 장면 그림(캐릭터 컷 · 표지 대체), 끝 알약 · 채점 막, 목표 체크리스트 시트(이룸 · 다음), 녹음 중 Hint · Type 잠금.

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function mount(
  state: MissionSessionState,
  options: { voice?: ReturnType<typeof voicePorts>; card?: MissionCard } = {},
) {
  const onSend = vi.fn<(text: string, mode: MissionInputMode) => void>();
  const view = render(
    <MissionTalkScreen
      insets={insets}
      card={options.card ?? cafeCard}
      state={state}
      onSend={onSend}
      onHint={() => undefined}
      onDismissHint={() => undefined}
      onQuit={() => undefined}
      onKeepGoing={() => undefined}
      onFinish={() => undefined}
      voice={options.voice ?? voicePorts()}
    />,
  );
  return {
    onSend,
    rerender: (next: MissionSessionState) =>
      view.rerender(
        <MissionTalkScreen
          insets={insets}
          card={options.card ?? cafeCard}
          state={next}
          onSend={onSend}
          onHint={() => undefined}
          onDismissHint={() => undefined}
          onQuit={() => undefined}
          onKeepGoing={() => undefined}
          onFinish={() => undefined}
          voice={options.voice ?? voicePorts()}
        />,
      ),
  };
}

const talking = sessionAfter(startedActions);
const U2 = "33333333-3333-4333-8333-333333333333";
const A2 = "44444444-4444-4444-8444-444444444444";

const orderTurn = [
  ...startedActions,
  { type: "send", text: "아메리카노 주세요", inputMode: "text" } as const,
  event("start", { userMessageId: U1, assistantMessageId: A1 }),
  event("delta", { segment: 0, kind: "speech", text: "네, 아메리카노요." }),
  event("correction", {
    userMessageId: U1,
    status: "ok",
    kind: "correction",
    original: "아메리카노 주세요",
    corrected: "아메리카노 한 잔 주세요",
    items: [{ original: "아메리카노", corrected: "아메리카노 한 잔", reason: "Add a counter." }],
    better: null,
    meaning: "One americano, please.",
  }),
  event("mission", { goals: [{ id: "order", done: true }], turnsLeft: 9, ended: null }),
  event("done", { assistantMessageId: A1, creditsSpent: 0, balance: null }),
];

test("MSC-UI1 목표를 이루면 HUD 아래 토스트(GOAL DONE · Required)가 Next 줄 자리에 2초 서고 낭독된다", () => {
  vi.useFakeTimers();
  const announced: string[] = [];
  vi.stubGlobal("NativeModules", {
    LynxAccessibilityModule: {
      accessibilityAnnounce: (args: { content: string }) => announced.push(args.content),
    },
  });
  const { rerender } = mount(talking);
  expect(maybe("roleplay-mission-goal-toast")).not.toBeInTheDocument();
  rerender(sessionAfter(orderTurn));
  expect(id("roleplay-mission-goal-toast")).toHaveTextContent("GOAL DONE · Required");
  expect(id("roleplay-mission-goal-toast")).toHaveTextContent("Order a drink");
  expect(maybe("roleplay-mission-next-goal")).not.toBeInTheDocument();
  expect(announced).toContain("GOAL DONE · Required: Order a drink");
  expect(id("roleplay-mission-goals")).toHaveTextContent("1/2");
  act(() => {
    vi.advanceTimersByTime(GOAL_TOAST_MS);
  });
  expect(maybe("roleplay-mission-goal-toast")).not.toBeInTheDocument();
  expect(id("roleplay-mission-next-goal")).toHaveTextContent("Next · Say how you'll pay");
});

test("MSC-UI2 고치기는 빨간 FIX 표 — 누르면 FIX 카드가 단추 줄 위에, 카드를 누르면 접힌다", () => {
  mount(sessionAfter(orderTurn));
  expect(id("roleplay-mission-my-line")).toHaveTextContent("아메리카노 주세요");
  expect(id("roleplay-mission-feedback-tag")).toHaveAttribute("data-kind", "correction");
  expect(id("roleplay-mission-feedback-tag")).toHaveAttribute("accessibility-label", "FIX");
  fireEvent.tap(id("roleplay-mission-feedback-tag"), {});
  expect(id("roleplay-mission-fix-card")).toHaveTextContent("아메리카노 한 잔 주세요");
  expect(id("roleplay-mission-subtitle")).toHaveAttribute("data-compact", "true");
  fireEvent.tap(id("roleplay-mission-fix-card"), {});
  expect(maybe("roleplay-mission-fix-card")).not.toBeInTheDocument();
});

test("MSC-UI3 받아 적은 글의 Edit — 글로 쓰기 모드를 그 글로 열고, 고쳐 보내면 voice", async () => {
  const voice = voicePorts({
    source: { heard: [fakeHeard("가지고 가요", false, "low_confidence")] },
  });
  const { onSend } = mount(talking, { voice });
  await settle();
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await settle();
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await settle();
  expect(id("roleplay-mission-subtitle")).toHaveAttribute("data-compact", "true");
  fireEvent.tap(id("roleplay-mission-heard-edit"), {});
  expect(maybe("roleplay-mission-heard-text")).not.toBeInTheDocument();
  expect(id("roleplay-mission-input")).toHaveAttribute("default-value", "가지고 가요");
  expect(id("roleplay-mission-send")).toHaveAttribute("data-enabled", "true");
  typeInto("roleplay-mission-input", "가지고 갈게요");
  fireEvent.tap(id("roleplay-mission-send"), {});
  expect(onSend).toHaveBeenCalledWith("가지고 갈게요", "voice");
});

test("MSC-UI4 녹음 중에는 Hint · Type이 잠기고, 마이크 위에 녹음 시간 · 아래 Tap to stop", async () => {
  mount(talking);
  await settle();
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await settle();
  expect(id("roleplay-mission-hint-button")).toHaveAttribute("data-enabled", "false");
  expect(id("roleplay-mission-type-button")).toHaveAttribute("data-enabled", "false");
  expect(id("roleplay-mission-composer-note")).toHaveTextContent("Listening… 0:00");
  expect(id("roleplay-mission-mic-bar")).toHaveTextContent("Tap to stop");
});

test("MSC-UI5 장면 그림 — 캐릭터 컷이 있으면 그 그림을 크롭해 깔고, 없으면 표지 그림, 둘 다 없으면 그림 없음", () => {
  const sceneCard: MissionCard = {
    ...cafeCard,
    imageUrl: "https://cdn/cover.webp",
    scene: { imageUrl: "https://cdn/images/u06-cafe/pre-5-v2.webp", zoom: 1.1, shiftY: 0 },
  };
  mount(talking, { card: sceneCard });
  const image = id("roleplay-mission-scene-art").querySelector("image");
  expect(image).toHaveAttribute("src", "https://cdn/images/u06-cafe/pre-5-v2.webp");
  expect(image).toHaveAttribute("mode", "aspectFill");
  cleanup();
  mount(talking, { card: { ...cafeCard, imageUrl: "https://cdn/cover.webp" } });
  expect(id("roleplay-mission-scene-art").querySelector("image")).toHaveAttribute(
    "src",
    "https://cdn/cover.webp",
  );
  cleanup();
  mount(talking);
  expect(id("roleplay-mission-scene-art").querySelector("image")).toBeNull();
});

test("MSC-UI6 턴 소진 — 자막 아래 「Out of turns」 알약(HUD 턴 알약 · 차례 띠는 없음), 채점 중이면 가운데 상자", async () => {
  const ended: MissionSessionState = {
    ...talking,
    phase: "ended",
    endReason: "turn_limit",
    turnsLeft: 0,
  };
  mount(ended);
  await settle();
  expect(id("roleplay-mission-status")).toHaveTextContent("Out of turns");
  expect(maybe("roleplay-mission-turns-left")).not.toBeInTheDocument();
  expect(maybe("roleplay-mission-turn-band")).not.toBeInTheDocument();
  expect(id("roleplay-mission-mic")).toHaveAttribute("accessibility-traits", "disabled");
  cleanup();
  mount({ ...ended, phase: "grading" });
  expect(id("roleplay-mission-status")).toHaveTextContent("Mission complete!");
  expect(id("roleplay-mission-status")).toHaveTextContent("Scoring your conversation…");
});

test("MSC-UI7 목표 시트(⑭) — 이룬 목표는 체크 · Done(턴 수는 데이터가 없어 뺌), 다음 목표는 Next, 아래 안내 · 닫으면 장면으로", () => {
  mount(sessionAfter(orderTurn));
  fireEvent.tap(id("roleplay-mission-goals"), {});
  expect(id("roleplay-mission-goal-order")).toHaveAttribute("data-done", "true");
  expect(id("roleplay-mission-goal-order")).toHaveTextContent("Done");
  expect(id("roleplay-mission-goal-order")).not.toHaveTextContent("Turn");
  expect(id("roleplay-mission-goal-order")).toHaveAttribute(
    "accessibility-label",
    "Order a drink, required, done",
  );
  expect(id("roleplay-mission-goal-pay")).toHaveAttribute("data-next", "true");
  expect(id("roleplay-mission-goal-pay")).toHaveTextContent("Next");
  expect(id("roleplay-mission-goals-sheet")).toHaveTextContent("REQUIRED1/2");
  expect(id("roleplay-mission-goals-sheet")).toHaveTextContent("OPTIONAL · BONUS0/2");
  expect(id("roleplay-mission-goals-sheet")).toHaveTextContent(
    "Finish the required goals to complete the mission.",
  );
  expect(maybe("roleplay-mission-goals-complete")).not.toBeInTheDocument();
  expect(maybe("roleplay-mission-goals-finish")).not.toBeInTheDocument();
  fireEvent.tap(id("ui-lynx-bottom-sheet-close"), {});
  expect(maybe("roleplay-mission-goals-sheet")).not.toBeInTheDocument();
});

test("MSC-UI8 필수를 다 이룬 뒤 목표 시트(⑮) — 초록 「Required complete」 띠, 다음은 선택 목표, Finish and see report는 끝내기", () => {
  const onFinish = vi.fn<() => void>();
  const done = sessionAfter([
    ...orderTurn,
    { type: "send", text: "카드로 할게요", inputMode: "text" },
    event("start", { userMessageId: U2, assistantMessageId: A2 }),
    event("delta", { segment: 0, kind: "speech", text: "네, 카드 받았습니다." }),
    event("mission", {
      goals: [
        { id: "order", done: true },
        { id: "pay", done: true },
      ],
      turnsLeft: 8,
      ended: null,
      requiredDone: true,
    }),
    event("done", { assistantMessageId: A2, creditsSpent: 0, balance: null }),
    { type: "continue" },
  ]);
  render(
    <MissionTalkScreen
      insets={insets}
      card={cafeCard}
      state={done}
      onSend={() => undefined}
      onHint={() => undefined}
      onDismissHint={() => undefined}
      onQuit={() => undefined}
      onKeepGoing={() => undefined}
      onFinish={onFinish}
      voice={voicePorts()}
    />,
  );
  fireEvent.tap(id("roleplay-mission-goals"), {});
  expect(id("roleplay-mission-goals-complete")).toHaveTextContent("Required complete");
  expect(id("roleplay-mission-goals-sheet")).toHaveTextContent("REQUIRED2/2");
  expect(id("roleplay-mission-goal-stay")).toHaveAttribute("data-next", "true");
  tapButton("roleplay-mission-goals-finish");
  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(maybe("roleplay-mission-goals-sheet")).not.toBeInTheDocument();
});
