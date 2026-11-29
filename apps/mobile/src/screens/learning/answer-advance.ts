// 보기를 고른 뒤 저절로 넘길지, 아래 Continue를 기다릴지 고르는 순수 함수입니다(D1-C 2026-11-28).

import type { AnswerResult } from "../../lib/answer-result";

/**
 * 맞히면 `delayMs` 뒤 저절로 넘기고, 틀리면 `null` — 고른 보기와 정답 보기를 함께 보이고 아래 「Continue」를 기다립니다.
 * 셸의 넘김 걸음(`advance.delayMs`)에 그대로 넣습니다.
 */
export function advanceDelayAfter(result: AnswerResult, delayMs: number): number | null {
  return result === "correct" ? delayMs : null;
}
