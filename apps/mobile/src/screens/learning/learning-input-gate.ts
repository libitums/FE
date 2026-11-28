// 답한 뒤 다음 문항이 화면에 설 때까지 탭을 받지 않는 자물쇠입니다(QA I8-1 · F9-1).
//
// 보기를 빠르게 연타하면 첫 탭이 답하고, 둘째 탭이 저절로 넘김 층을 눌러 다음 문항으로 보내고, 셋째 탭이 아직 보이지
// 않는(시작값 · 들어오는 중) 새 문항의 보기를 눌렀습니다 — 사용자는 보지도 못한 문항이 오답으로 세어져 복습에 들어갔습니다.
// 탭은 메인 스레드가 그린 화면에서 나지만 판정은 백그라운드의 **지금 상태**로 하므로, 화면이 따라오기 전의 탭이 새 문항에
// 닿습니다. 그래서 자물쇠는 백그라운드가 상태를 바꾸는 그 렌더에서 닫히고, 새 문항의 전환이 끝나(`idle`) 실제로 선 뒤에
// 열립니다. 저절로 넘김 층은 걸음이 생긴 뒤 잠깐(판정을 읽을 시간) 탭을 받지 않습니다 — 답한 연타가 그대로 넘김이 되지
// 않게 합니다. 타이머가 넘기는 길은 그대로입니다.

import { createContext, useContext, useRef } from "@lynx-js/react";

import type { QuestionTransitionPhase } from "./question-transition";

/** 넘김 걸음이 생긴 뒤 층 탭을 받지 않는 시간(ms)입니다. 저절로 넘김(2.5초)보다 충분히 짧습니다. */
export const ADVANCE_TAP_HOLD_MS = 1000;

/** 새 문항(또는 완료 장면)의 전환이 끝나 실제로 섰을 때만 입력을 받습니다. */
export function learningInputOpen(phase: QuestionTransitionPhase): boolean {
  return phase === "idle";
}

/** 넘김 걸음이 생긴 시각(`armedAtMs`)에서 `ADVANCE_TAP_HOLD_MS`가 지났을 때만 층 탭으로 넘깁니다. */
export function advanceTapOpen(armedAtMs: number, nowMs: number): boolean {
  const elapsed = nowMs - armedAtMs;
  // 기기 시계가 뒤로 감기면(시간 동기화 · 수동 변경) 경과가 음수가 됩니다 — 그때 막으면 시계가 따라올 때까지 층이 먹지 않으므로 엽니다.
  return elapsed < 0 || elapsed >= ADVANCE_TAP_HOLD_MS;
}

/** 셸이 내려 주는 자물쇠입니다. `open()`은 탭을 받는 순간의 상태를 읽습니다. */
export type LearningInputGate = { readonly open: () => boolean };

const alwaysOpen: LearningInputGate = { open: () => true };

/** 셸 밖(단독 부품 · 스토리북)에서는 언제나 열려 있습니다. */
export const LearningInputGateContext = createContext<LearningInputGate>(alwaysOpen);

export function useLearningInputGate(): LearningInputGate {
  return useContext(LearningInputGateContext);
}

/**
 * 셸이 내려 줄 자물쇠를 만듭니다. 객체는 셸이 서 있는 동안 하나이고(Provider 값이 렌더마다 갈리지 않습니다), `open()`은
 * 탭을 받는 순간 가장 최근 렌더의 전환 단계를 읽습니다.
 */
export function useLearningShellInputGate(phase: QuestionTransitionPhase): LearningInputGate {
  const latest = useRef(phase);
  // oxlint-disable-next-line react/immutability -- ReactLynx useRef는 렌더 · effect에서 갱신하는 mutable ref입니다.
  latest.current = phase;
  const gate = useRef<LearningInputGate>({
    open: () => !guardOn || learningInputOpen(latest.current),
  });
  return gate.current;
}

// 자물쇠는 시간에 기대므로, 문항을 잇달아 푸는 것이 주제인 시험이 전환마다 기다리지 않게 시험 환경에서 기본으로 끕니다
// (`vitest.setup.ts`). 자물쇠를 보는 시험이 켭니다 — 티켓 기다림(`setTicketDropWaitForTests`)과 같은 자리입니다.
let guardOn = true;

export function setLearningInputGateForTests(on: boolean): void {
  guardOn = on;
}

export function learningInputGateOn(): boolean {
  return guardOn;
}
