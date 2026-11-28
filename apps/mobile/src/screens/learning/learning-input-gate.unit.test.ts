import { describe, expect, test } from "vitest";

import { ADVANCE_TAP_HOLD_MS, advanceTapOpen, learningInputOpen } from "./learning-input-gate";

describe("learningInputOpen — 새 문항이 실제로 선 뒤에만 탭을 받는다 (QA I8-1)", () => {
  test("전환이 없을 때(idle)는 받는다", () => {
    expect(learningInputOpen("idle")).toBe(true);
  });

  test("시작값(primed) — 새 문항이 아직 보이지 않으면 받지 않는다", () => {
    expect(learningInputOpen("primed")).toBe(false);
  });

  test("들어오는 중(entering)에는 받지 않는다", () => {
    expect(learningInputOpen("entering")).toBe(false);
  });
});

describe("advanceTapOpen — 답한 연타가 곧바로 넘김이 되지 않는다", () => {
  test("걸음이 생긴 직후의 층 탭은 넘기지 않는다", () => {
    expect(advanceTapOpen(5_000, 5_000)).toBe(false);
    expect(advanceTapOpen(5_000, 5_000 + ADVANCE_TAP_HOLD_MS - 1)).toBe(false);
  });

  test("판정을 읽을 시간이 지나면 층 탭으로 넘긴다", () => {
    expect(advanceTapOpen(5_000, 5_000 + ADVANCE_TAP_HOLD_MS)).toBe(true);
    expect(advanceTapOpen(5_000, 9_000)).toBe(true);
  });

  test("기기 시계가 뒤로 감겨 경과가 음수면 막지 않는다", () => {
    expect(advanceTapOpen(5_000, 4_000)).toBe(true);
  });

  test("기다림은 저절로 넘김(2.5초)보다 짧다 — 손으로 앞당기는 길이 남는다", () => {
    expect(ADVANCE_TAP_HOLD_MS).toBeLessThan(2500);
  });
});
