import { expect, test } from "vitest";

import type { AnswerResult } from "../../lib/answer-result";
import { uiCopyEn } from "../../lib/ui-copy-en";
import { lessonGradeOf, lessonPassMarkOf } from "./lesson-complete";
import { lessonReviewTitle } from "./LessonCompleteReviewSummary";

// `unit` 계층(QA F5-4 · F2-3 · F8-2 · F4-3 · F1-15): 결과 등급 · 다시 풀기 미통과 제목 · 통과 기준 한 줄의 순수 규칙.

const resultsOf = (correct: number, incorrect: number): AnswerResult[] => [
  ...Array.from({ length: correct }, (): AnswerResult => "correct"),
  ...Array.from({ length: incorrect }, (): AnswerResult => "incorrect"),
];

test("LG1. 등급은 첫 시도 정답률이다 — 90% 이상 AMAZING · 75% 이상 GREAT · 60% 이상 GOOD · 그 아래 PASSED", () => {
  expect(lessonGradeOf({ results: resultsOf(10, 0) })).toBe("AMAZING");
  expect(lessonGradeOf({ results: resultsOf(9, 1) })).toBe("AMAZING");
  expect(lessonGradeOf({ results: resultsOf(8, 2) })).toBe("GREAT");
  expect(lessonGradeOf({ results: resultsOf(3, 1) })).toBe("GREAT");
  expect(lessonGradeOf({ results: resultsOf(7, 3) })).toBe("GOOD");
  expect(lessonGradeOf({ results: resultsOf(6, 4) })).toBe("GOOD");
  expect(lessonGradeOf({ results: resultsOf(5, 5) })).toBe("PASSED");
});

test("LG2. 다시 풀기로 고친 수는 첫 시도 정답에서 뺀다 — 9개 틀리고 고쳐 통과해도 AMAZING이 아니다(QA F5-4)", () => {
  // 15문항 중 처음 6개 맞힘 → 다시 풀기로 3개 고쳐 9/15 통과. 첫 시도 6/15 = 40%.
  const reviewed = resultsOf(9, 6);
  expect(lessonGradeOf({ results: reviewed, fixedCount: 3 })).toBe("PASSED");
  // 복습 5/10 통과(QA F2-3) — 50%.
  expect(lessonGradeOf({ results: resultsOf(6, 4), fixedCount: 1 })).toBe("PASSED");
});

test("LG3. 정답 보기로 맞힌 수도 뺀다(QA F1-13과 같은 자리)", () => {
  expect(lessonGradeOf({ results: resultsOf(10, 0), revealedCount: 2 })).toBe("GREAT");
  expect(lessonGradeOf({ results: resultsOf(10, 0), revealedCount: 10 })).toBe("PASSED");
});

test("LG4. 채점 문항이 없으면 만점 제목과 같이 AMAZING이다", () => {
  expect(lessonGradeOf({ results: [] })).toBe("AMAZING");
});

test("LG5. 통과 기준 한 줄의 세 수 — 맞힌 수 · 60% 올림 필요 수 · 판정 문항 수", () => {
  expect(lessonPassMarkOf(["correct", "incorrect"], 2)).toEqual({
    correct: 1,
    required: 2,
    total: 2,
  });
  expect(lessonPassMarkOf(resultsOf(10, 7), 17)).toEqual({ correct: 10, required: 11, total: 17 });
});

test("LG6. 다시 풀고도 미통과면 하나 모자랄 때만 SO CLOSE!, 그보다 멀면 LESSON FAILED(QA F8-2)", () => {
  expect(lessonReviewTitle("failed", { outcomes: ["missed"], remainingToPass: 1 }, uiCopyEn)).toBe(
    "SO CLOSE!",
  );
  expect(
    lessonReviewTitle("failed", { outcomes: ["missed", "missed"], remainingToPass: 2 }, uiCopyEn),
  ).toBe("LESSON FAILED");
  expect(lessonReviewTitle("passed", { outcomes: ["fixed"], remainingToPass: 0 }, uiCopyEn)).toBe(
    "LESSON COMPLETE!",
  );
});

test("LG7. 통과 기준 문장은 세 수를 한 문장에 함께 적는다(QA F4-3 · F1-15)", () => {
  expect(uiCopyEn.lessonComplete.passMark(1, 2, 2)).toBe(
    "To pass, you need 2 of 2 right. You got 1.",
  );
  expect(uiCopyEn.lessonComplete.review.neededMore(10, 11, 17)).toBe(
    "To pass, you need 11 of 17 right. You got 10. Try the lesson again — it’ll feel easier now.",
  );
});
