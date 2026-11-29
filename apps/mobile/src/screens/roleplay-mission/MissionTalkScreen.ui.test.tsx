import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render } from "@lynx-js/react/testing-library";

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
  tapDialogAction,
  tapRound,
  typeInto,
  voicePorts,
} from "./mission-ui.test-support";
import type { MissionInputMode, MissionSessionState } from "./roleplay-mission.contract";

// `ui` 계층(MT-UI1 ~): 미션 대화 화면(안 A 장면 몰입형 · 말하기 우선)을 실제 컴포넌트로 — 국면별 렌더(자막 상자의 진입 대사 ·
// 입력 중 점 · 끝 · 채점 중), HUD 목표 점과 체크리스트 시트의 접근성 이름, 글로 쓰기 모드 · 마이크(서버 받아 적기 → 바로 보냄) ·
// 힌트 카드(그대로 쓰기) · 그만두기 확인, 계속하기 / 끝내기 · 성공 뒤 그만두기 · 접힌 교정 표 → 떠 있는 카드 · 대화 기록 시트.
// 목표 토스트 · 받아 적은 글 확인 줄은 `MissionTalkScene.ui.test.tsx`. 음성의 다른 가지는 `MissionTalkVoice.ui.test.tsx`. 상태는 순수 리듀서로 만든다.

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function mount(state: MissionSessionState, voice = voicePorts()) {
  const onSend = vi.fn<(text: string, mode: MissionInputMode) => void>();
  const onHint = vi.fn<() => void>();
  const onDismissHint = vi.fn<() => void>();
  const onQuit = vi.fn<() => void>();
  const onKeepGoing = vi.fn<() => void>();
  const onFinish = vi.fn<() => void>();
  render(
    <MissionTalkScreen
      insets={insets}
      card={cafeCard}
      state={state}
      onSend={onSend}
      onHint={onHint}
      onDismissHint={onDismissHint}
      onQuit={onQuit}
      onKeepGoing={onKeepGoing}
      onFinish={onFinish}
      voice={voice}
    />,
  );
  return { onSend, onHint, onDismissHint, onQuit, onKeepGoing, onFinish, voice };
}

const talking = sessionAfter(startedActions);

test("MT-UI1 대화 시작 — 자막 상자의 진입 대사 · HUD 목표 점(필수 둘 | 선택 둘) · Next · 차례 띠의 남은 턴 · 힌트 배지, 목표 점을 누르면 체크리스트 시트", async () => {
  mount(talking);
  await settle();
  expect(id("roleplay-mission-talk")).toHaveAttribute("data-phase", "talking");
  // 남은 턴은 HUD 알약이 아니라 단추 줄 위 차례 띠(2026-11-30).
  expect(maybe("roleplay-mission-turns-left")).not.toBeInTheDocument();
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("10 left");
  expect(id("roleplay-mission-turn-band-count")).toHaveAttribute(
    "accessibility-label",
    "10 turns left",
  );
  expect(id("roleplay-mission-subtitle")).toHaveTextContent("반가워요. 뭐 드릴까요?");
  expect(id("roleplay-mission-subtitle")).toHaveTextContent("카페 직원");
  expect(id("roleplay-mission-goals")).toHaveTextContent("0/2");
  expect(id("roleplay-mission-goals")).toHaveAttribute(
    "accessibility-label",
    "Open goals, 0 of 2 required done",
  );
  expect(id("roleplay-mission-goal-dot-order")).toHaveAttribute("data-done", "false");
  expect(id("roleplay-mission-next-goal")).toHaveTextContent("Next · Order a drink · Required");
  // 말하기 우선 — 글 칸은 Type을 눌러야 섭니다.
  expect(maybe("roleplay-mission-input")).not.toBeInTheDocument();
  expect(id("roleplay-mission-mic")).toHaveAttribute("accessibility-label", "Speak, 10 turns left");
  expect(id("roleplay-mission-mic-bar")).toHaveTextContent("Tap to speak");
  expect(id("roleplay-mission-type-button")).toHaveAttribute("accessibility-label", "Type instead");
  fireEvent.tap(id("roleplay-mission-goals"), {});
  expect(id("roleplay-mission-goals-sheet")).toBeInTheDocument();
  expect(id("roleplay-mission-goals-sheet")).toHaveTextContent("Order a coffee");
  expect(id("roleplay-mission-goals-sheet")).toHaveTextContent("10 turns left");
  expect(id("roleplay-mission-goals-sheet")).toHaveTextContent("3 hints left");
  expect(id("roleplay-mission-goal-order")).toHaveAttribute("data-next", "true");
  expect(id("roleplay-mission-goal-order")).toHaveAttribute(
    "accessibility-label",
    "Order a drink, next goal, not done",
  );
  expect(id("roleplay-mission-goal-pay")).toHaveAttribute(
    "accessibility-label",
    "Say how you'll pay, required, not done",
  );
  expect(id("roleplay-mission-goal-price")).toHaveAttribute(
    "accessibility-label",
    "Ask how much it is, optional, not done",
  );
  expect(id("roleplay-mission-hint-button")).toHaveTextContent("3");
  expect(id("roleplay-mission-hint-button")).toHaveAttribute(
    "accessibility-label",
    "Hint, 3 left, minus 5 points",
  );
  expect(id("roleplay-mission-talk-quit")).toBeInTheDocument();
});

test("MT-UI2 Type을 누르면 글로 쓰기 모드 — 글을 치고 보내면 글 그대로 text로 보내고 말하기 줄로 돌아간다, 빈 글은 보내기가 잠긴다", async () => {
  const { onSend } = mount(talking);
  await settle();
  fireEvent.tap(id("roleplay-mission-type-button"), {});
  expect(maybe("roleplay-mission-mic")).not.toBeInTheDocument();
  expect(id("roleplay-mission-speak-instead")).toHaveAttribute(
    "accessibility-label",
    "Speak instead",
  );
  expect(id("roleplay-mission-send")).toHaveAttribute("data-enabled", "false");
  typeInto("roleplay-mission-input", "아메리카노 한 잔 주세요");
  expect(id("roleplay-mission-send")).toHaveAttribute("data-enabled", "true");
  expect(id("roleplay-mission-send")).toHaveAttribute("accessibility-label", "Send");
  fireEvent.tap(id("roleplay-mission-send"), {});
  expect(onSend).toHaveBeenCalledWith("아메리카노 한 잔 주세요", "text");
  expect(maybe("roleplay-mission-input")).not.toBeInTheDocument();
  expect(id("roleplay-mission-mic")).toBeInTheDocument();
  // 마이크(말하기로 돌아가기)는 쓰던 글 없이 단추 줄로 돌아갑니다.
  fireEvent.tap(id("roleplay-mission-type-button"), {});
  fireEvent.tap(id("roleplay-mission-speak-instead"), {});
  expect(maybe("roleplay-mission-composer")).not.toBeInTheDocument();
});

test("MT-UI3 답 기다림 — 자막 상자 안에 입력 중 점, 보낸 말은 한 줄로 남고 마이크 · Type이 잠긴다", () => {
  mount(sessionAfter([...startedActions, { type: "send", text: "안녕하세요", inputMode: "text" }]));
  expect(id("roleplay-mission-typing")).toHaveAttribute(
    "accessibility-label",
    "카페 직원 is typing",
  );
  expect(id("roleplay-mission-subtitle")).toContainElement(id("roleplay-mission-typing"));
  expect(id("roleplay-mission-my-line")).toHaveTextContent("안녕하세요");
  expect(id("roleplay-mission-mic")).toHaveAttribute("accessibility-traits", "disabled");
  expect(id("roleplay-mission-type-button")).toHaveAttribute("data-enabled", "false");
});

test("MT-UI4 이룬 목표는 점이 체크되고 시트 낭독이 done, 교정은 접힌 표 — 누르면 떠 있는 카드로 연다", async () => {
  const state = sessionAfter([
    ...startedActions,
    { type: "send", text: "가지고 가요", inputMode: "text" },
    event("start", { userMessageId: U1, assistantMessageId: A1 }),
    event("delta", { segment: 0, kind: "speech", text: "네, 포장해 드릴게요." }),
    event("correction", {
      userMessageId: U1,
      status: "ok",
      kind: "better",
      original: "가지고 가요",
      corrected: "포장이요",
      items: [],
      better: null,
      meaning: "To go, please.",
    }),
    event("mission", { goals: [{ id: "stay", done: true }], turnsLeft: 9, ended: null }),
    event("done", { assistantMessageId: A1, creditsSpent: 0, balance: null }),
  ]);
  mount(state);
  await settle();
  expect(id("roleplay-mission-goal-dot-stay")).toHaveAttribute("data-done", "true");
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("9 left");
  expect(id("roleplay-mission-subtitle")).toHaveTextContent("네, 포장해 드릴게요.");
  expect(id("roleplay-mission-feedback-tag")).toHaveAttribute("data-kind", "better");
  expect(id("roleplay-mission-feedback-tag")).toHaveTextContent("MORE NATURAL");
  expect(maybe("roleplay-mission-better-card")).not.toBeInTheDocument();
  fireEvent.tap(id("roleplay-mission-feedback-tag"), {});
  expect(id("roleplay-mission-feedback-tag")).toHaveAttribute("data-open", "true");
  // 더 나은 표현 — 대본형 close와 같은 말(✓ · 초록 제목 · 점선 정답 상자), 제목 낱말은 메신저 교정과 같은 「MORE NATURAL」.
  expect(id("roleplay-mission-better-card")).toHaveAttribute("data-kind", "better");
  expect(id("roleplay-mission-better-card-title")).toHaveTextContent("MORE NATURAL");
  expect(id("roleplay-mission-better-card-answer-ko")).toHaveTextContent("포장이요");
  expect(id("roleplay-mission-better-card-answer-meaning")).toHaveTextContent("To go, please.");
  expect(maybe("roleplay-mission-fix-card")).not.toBeInTheDocument();
  // 다시 누르면 접힙니다. 대화 기록 시트에는 지난 교정 카드 · 상대 말이 그대로 있습니다.
  fireEvent.tap(id("roleplay-mission-feedback-tag"), {});
  expect(maybe("roleplay-mission-better-card")).not.toBeInTheDocument();
  tapRound("roleplay-mission-log-button");
  expect(id("roleplay-mission-log")).toHaveTextContent("네, 포장해 드릴게요.");
  expect(id("roleplay-mission-log")).toContainElement(id("roleplay-mission-better-card"));
  fireEvent.tap(id("roleplay-mission-goals"), {});
  expect(id("roleplay-mission-goal-stay")).toHaveAttribute(
    "accessibility-label",
    "Say for here or to go, optional, done",
  );
});

test("MT-UI5 보내지 못한 글은 Not sent와 다시 보내기 — 누르면 그 줄 id와 함께 같은 글을 다시 보낸다(실패 줄은 치움)", () => {
  const { onSend } = mount(
    sessionAfter([
      ...startedActions,
      { type: "send", text: "안녕", inputMode: "voice" },
      { type: "turn-closed" },
    ]),
  );
  fireEvent.tap(id("messenger-chat-unsent-retry"), { eventType: "catchEvent" });
  expect(onSend).toHaveBeenCalledWith("안녕", "voice", "me-1");
});

test("MT-UI6 마이크 — 눌러 녹음 · 눌러 끝, 서버가 받아 적어 확신이 높으면 바로 voice로 보낸다", async () => {
  const voice = voicePorts({
    source: { heard: [fakeHeard("카드로 할게요", true, "ok")] },
  });
  const { onSend } = mount(talking, voice);
  await settle();
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await settle();
  expect(id("roleplay-mission-mic")).toHaveAttribute("data-listening", "true");
  expect(id("roleplay-mission-mic")).toHaveAttribute("accessibility-label", "Stop");
  expect(id("roleplay-mission-composer-note")).toHaveTextContent("Listening… 0:00");
  expect(voice.device.recording()).toBe(true);
  fireEvent.tap(id("roleplay-mission-mic"), {});
  expect(id("roleplay-mission-mic")).toHaveAttribute("data-transcribing", "true");
  expect(id("roleplay-mission-composer-note")).toHaveTextContent("Transcribing…");
  await settle();
  expect(onSend).toHaveBeenCalledWith("카드로 할게요", "voice");
  expect(maybe("roleplay-mission-composer-note")).not.toBeInTheDocument();
});

test("MT-UI7 힌트 단추 → 부름, 펼친 카드는 한국어 · 로마자 · 뜻 · 감점 안내, Use this는 입력 칸을 채운다", async () => {
  const { onHint, onDismissHint } = mount(talking);
  await settle();
  fireEvent.tap(id("roleplay-mission-hint-button"), {});
  expect(onHint).toHaveBeenCalledTimes(1);
  cleanup();
  const withHint = sessionAfter([
    ...startedActions,
    { type: "hint-requested" },
    {
      type: "hint-received",
      value: {
        goalId: "pay",
        ko: "카드로 할게요.",
        roman: "kadeuro halgeyo.",
        meaning: "I'll pay by card.",
        hintsLeft: 2,
      },
    },
  ]);
  const second = mount(withHint);
  await settle();
  expect(id("roleplay-mission-hint-card")).toHaveTextContent("카드로 할게요.");
  expect(id("roleplay-mission-hint-card")).toHaveTextContent("kadeuro halgeyo.");
  expect(id("roleplay-mission-hint-card")).toHaveTextContent("Each hint takes 5 points.");
  expect(id("roleplay-mission-hint-button")).toHaveTextContent("2");
  tapButton("roleplay-mission-hint-use");
  // Use this는 글로 쓰기 모드를 예문으로 채워 엽니다 — 거기서는 Hint가 작은 알약입니다.
  expect(id("roleplay-mission-hint-button")).toHaveTextContent("Hint · 2 left");
  expect(second.onDismissHint).toHaveBeenCalledTimes(1);
  expect(id("roleplay-mission-send")).toHaveAttribute("data-enabled", "true");
  fireEvent.tap(id("roleplay-mission-send"), {});
  expect(second.onSend).toHaveBeenCalledWith("카드로 할게요.", "text");
  expect(onDismissHint).not.toHaveBeenCalled();
});

test("MT-UI8 힌트를 다 쓰면 힌트 단추가 잠긴다", () => {
  mount(
    sessionAfter([...startedActions, { type: "hint-requested" }, { type: "hint-unavailable" }]),
  );
  expect(id("roleplay-mission-hint-button")).toHaveAttribute("data-enabled", "false");
  expect(id("roleplay-mission-hint-button")).toHaveAttribute("accessibility-traits", "disabled");
});

test("MT-UI9 끝 · 채점 중 — 끝 줄과 채점 중 줄, 입력이 잠긴다", () => {
  const ended = sessionAfter([
    ...startedActions,
    { type: "send", text: "카드로 할게요", inputMode: "text" },
    event("start", { userMessageId: U1, assistantMessageId: A1 }),
    event("delta", { segment: 0, kind: "speech", text: "감사합니다." }),
    event("mission", {
      goals: [
        { id: "order", done: true },
        { id: "pay", done: true },
      ],
      turnsLeft: 8,
      ended: "goals",
    }),
    event("done", { assistantMessageId: A1, creditsSpent: 0, balance: null }),
  ]);
  mount(ended);
  expect(id("roleplay-mission-status")).toHaveTextContent("Mission complete!");
  expect(id("roleplay-mission-mic")).toHaveAttribute("accessibility-traits", "disabled");
  cleanup();
  mount({ ...ended, phase: "grading" });
  expect(id("roleplay-mission-status")).toHaveTextContent("Scoring your conversation…");
});

test("MT-UI10 그만두기 — 확인 다이얼로그, Keep going이면 머물고 Quit이면 onQuit", () => {
  const { onQuit } = mount(talking);
  tapRound("roleplay-mission-talk-quit");
  expect(id("roleplay-mission-quit-dialog")).toHaveTextContent("Quit this mission?");
  tapDialogAction("cancel");
  expect(maybe("roleplay-mission-quit-dialog")).not.toBeInTheDocument();
  expect(onQuit).not.toHaveBeenCalled();
  tapRound("roleplay-mission-talk-quit");
  tapDialogAction("quit");
  expect(onQuit).toHaveBeenCalledTimes(1);
});

const requiredDoneTurn = [
  ...startedActions,
  { type: "send", text: "카드로 할게요", inputMode: "text" } as const,
  event("start", { userMessageId: U1, assistantMessageId: A1 }),
  event("delta", { segment: 0, kind: "speech", text: "네, 카드 받았습니다." }),
  event("mission", {
    goals: [
      { id: "order", done: true },
      { id: "pay", done: true },
    ],
    turnsLeft: 7,
    ended: null,
    requiredDone: true,
  }),
  event("done", { assistantMessageId: A1, creditsSpent: 0, balance: null }),
];

test("MT-UI11 필수를 이루면 Mission success! 카드 — Keep going · Finish(HUD 턴 알약의 성공 표시는 걷음)", async () => {
  const state = sessionAfter(requiredDoneTurn);
  const { onKeepGoing, onFinish } = mount(state);
  await settle();
  expect(id("roleplay-mission-success-card")).toHaveTextContent("Mission success!");
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("7 left");
  expect(id("roleplay-mission-goals")).toHaveTextContent("2/2");
  expect(maybe("roleplay-mission-finish-button")).not.toBeInTheDocument();
  tapButton("roleplay-mission-success-continue");
  expect(onKeepGoing).toHaveBeenCalledTimes(1);
  tapButton("roleplay-mission-success-finish");
  expect(onFinish).toHaveBeenCalledTimes(1);
});

test("MT-UI12 카드를 닫으면 HUD 오른쪽에 Finish 알약이 남고, 누르면 끝내기", async () => {
  const { onFinish } = mount(sessionAfter([...requiredDoneTurn, { type: "continue" }]));
  await settle();
  expect(maybe("roleplay-mission-success-card")).not.toBeInTheDocument();
  expect(id("roleplay-mission-finish-button")).toHaveTextContent("Finish");
  fireEvent.tap(id("roleplay-mission-finish-button"), {});
  expect(onFinish).toHaveBeenCalledTimes(1);
});

test("MT-UI13 성공 뒤 그만두기 — 대화상자 문구가 끝내기로 바뀐다", () => {
  const { onQuit } = mount(sessionAfter([...requiredDoneTurn, { type: "continue" }]));
  tapRound("roleplay-mission-talk-quit");
  expect(id("roleplay-mission-quit-dialog")).toHaveTextContent("Finish this mission?");
  expect(id("roleplay-mission-quit-dialog")).toHaveTextContent(
    "You've done the required goals, so we'll score your conversation and show your report.",
  );
  tapDialogAction("quit");
  expect(onQuit).toHaveBeenCalledTimes(1);
});

test("MT-UI14 끝내기로 닫히면 끝 줄이 Mission complete!", () => {
  mount(sessionAfter([...requiredDoneTurn, { type: "finish-requested" }]));
  expect(id("roleplay-mission-talk")).toHaveAttribute("data-phase", "ended");
  expect(id("roleplay-mission-status")).toHaveTextContent("Mission complete!");
  expect(maybe("roleplay-mission-success-card")).not.toBeInTheDocument();
});
