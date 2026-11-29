import { describe, expect, test } from "vitest";

import { advanceDelayAfter } from "./answer-advance";

// `unit` 계층(D1-C 2026-11-28): 보기를 고른 뒤 저절로 넘길지, 아래 Continue를 기다릴지 고르는 순수 함수입니다.

describe("advanceDelayAfter (AA1)", () => {
  test("정답이면 주어진 기다림 뒤 저절로 넘긴다", () => {
    expect(advanceDelayAfter("correct", 2500)).toBe(2500);
    expect(advanceDelayAfter("correct", 4100)).toBe(4100);
  });

  test("오답이면 저절로 넘기지 않는다(null) — 정답을 보고 Continue로 넘긴다", () => {
    expect(advanceDelayAfter("incorrect", 2500)).toBeNull();
  });
});
