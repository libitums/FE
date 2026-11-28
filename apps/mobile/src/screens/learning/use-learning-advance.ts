import { useEffect, useRef } from "@lynx-js/react";

import { focusAccessibilityElement } from "../../lib/accessibility";

import { advanceTapOpen, learningInputGateOn } from "./learning-input-gate";
import type { LearningShellProps } from "./learning-shell-props";

type AdvanceStep = NonNullable<LearningShellProps["advance"]>;

export type LearningAdvance = {
  /** 걸음을 한 번만 밟습니다(타이머 · 층 탭 · 판 안 Continue 공통). */
  readonly runAdvance: (step: AdvanceStep) => void;
  /** 넘김 층의 탭입니다 — 걸음이 생긴 직후의 탭(답한 연타)은 넘기지 않습니다. */
  readonly handleAdvance: () => void;
};

/**
 * 스스로 넘어가는 걸음입니다. 타이머가 저절로 밟거나 사용자가 층을 눌러 앞당기거나 둘 중 하나이고, **둘이 겹쳐 두 번
 * 밟히면 문항 하나가 통째로 건너뛰어집니다.** 그 겹침을 껍데기가 혼자 막습니다 — 「부른 뒤 `advance`가 바뀌어 cleanup이
 * 정리한다」에 기대면 걸음을 주는 화면이 그렇게 만들어 줄 때만 참인 규칙이 되고, 어긋나는 순간은 조용합니다.
 *
 * 자물쇠는 **이미 밟은 걸음 자체**입니다. boolean이 아니라 밟은 객체를 적어 두므로 다음 걸음이 오면(참조가 갈리면)
 * 저절로 열립니다.
 *
 * 층 탭은 걸음이 생긴 뒤 `ADVANCE_TAP_HOLD_MS` 동안 넘기지 않습니다(QA I8-1). 보기를 연타하면 답한 탭 바로 뒤의 탭이 층에
 * 닿아 판정을 보기도 전에 넘어갔고, 그 뒤 탭이 아직 서지 않은 다음 문항에 닿았습니다. 시각은 걸음의 effect가 적고, 그보다
 * 먼저 온 탭은 방금 생긴 걸음의 탭이라 넘기지 않습니다.
 */
export function useLearningAdvance(advance: LearningShellProps["advance"]): LearningAdvance {
  const spentAdvance = useRef<LearningShellProps["advance"]>(undefined);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const armedStep = useRef<LearningShellProps["advance"]>(undefined);
  const armedAt = useRef(0);

  const runAdvance = (step: AdvanceStep): void => {
    if (spentAdvance.current === step) {
      return;
    }
    // oxlint-disable-next-line react/immutability -- ReactLynx useRef는 렌더 · effect에서 갱신하는 mutable ref입니다.
    spentAdvance.current = step;
    if (advanceTimer.current !== null) {
      clearTimeout(advanceTimer.current);
      // oxlint-disable-next-line react/immutability -- ReactLynx useRef는 렌더 · effect에서 갱신하는 mutable ref입니다.
      advanceTimer.current = null;
    }
    step.run();
  };

  const handleAdvance = (): void => {
    "background only";
    if (advance === undefined) {
      return;
    }
    // 아직 시각을 적지 못한 걸음(effect보다 먼저 온 탭)은 방금 생긴 걸음입니다.
    const armed = armedStep.current === advance && advanceTapOpen(armedAt.current, Date.now());
    if (learningInputGateOn() && !armed) {
      return;
    }
    runAdvance(advance);
  };

  // dep이 `advance`라 걸음이 생길 때 한 번 걸리고, cleanup이 화면을 떠나는 길과 걸음이 사라지는 길을 함께 집습니다.
  useEffect(() => {
    // 기다리는 걸음(`delayMs: null`)은 타이머가 없습니다 — 아래 Continue만 밟습니다.
    if (advance === undefined || advance.delayMs === null) {
      return;
    }
    // oxlint-disable-next-line react/immutability -- ReactLynx useRef는 렌더 · effect에서 갱신하는 mutable ref입니다.
    armedStep.current = advance;
    // oxlint-disable-next-line react/immutability -- ReactLynx useRef는 렌더 · effect에서 갱신하는 mutable ref입니다.
    armedAt.current = Date.now();
    const timer = setTimeout(() => runAdvance(advance), advance.delayMs);
    // oxlint-disable-next-line react/immutability -- ReactLynx useRef는 렌더 · effect에서 갱신하는 mutable ref입니다.
    advanceTimer.current = timer;
    return () => {
      clearTimeout(timer);
      advanceTimer.current = null;
    };
  }, [advance]);

  return { runAdvance, handleAdvance };
}

/** 셸 아래 주 버튼의 요소 id입니다 — 접근성 초점을 옮기는 표적입니다(`LearningShellActions`). */
export const SHELL_ACTION_ID = "learning-shell-action";
const NEXT_FRAME_MS = 16;

/**
 * 기다리는 걸음이 서면 다음 프레임에 스크린리더 초점을 아래 Continue로 옮깁니다(D1-C). 판정 배지 · 정답 보기를 지나 넘길
 * 단추를 찾아 헤매지 않게 합니다. 저절로 넘기는 걸음은 옮기지 않습니다.
 */
export function useFocusShellAction(waiting: LearningShellProps["advance"]): void {
  // 기다림에 들어서는 순간에만 옮깁니다 — 걸음 객체가 렌더마다 새로 와도 초점을 다시 당기지 않습니다.
  const entered = waiting !== undefined;
  useEffect(() => {
    if (!entered) return;
    const handle = setTimeout(() => focusAccessibilityElement(SHELL_ACTION_ID), NEXT_FRAME_MS);
    return () => clearTimeout(handle);
  }, [entered]);
}
