import { afterEach, expect, test } from "vitest";

import { clearLessonMemory, lessonRevealedField } from "./lesson-memory";
import { noteLessonAnswer } from "./lesson-revealed-answers";
import { lessonSpeakingSkipOf, skipLessonSpeaking } from "./lesson-speaking-skip";

// `unit` 계층: 레슨 하나 동안만 사는 기억(말하기 건너뜀 ADR-0206 · 정답 보기 수 QA F1-13)은 한 번에 비워지고, 결과 route에는
// 정답 보기 수가 있을 때만 실린다.

afterEach(clearLessonMemory);

test("LM1. 레슨 기억을 비우면 말하기 건너뜀과 정답 보기 수가 함께 비워진다", () => {
  skipLessonSpeaking("u01:S1", "mic:not-now");
  noteLessonAnswer({ outcome: "correct", hintUsed: "show" });
  expect(lessonRevealedField()).toEqual({ revealedCount: 1 });

  clearLessonMemory();

  expect(lessonSpeakingSkipOf("u01:S1")).toBeNull();
  expect(lessonRevealedField()).toEqual({});
});

test("LM2. 정답 보기 수가 0이면 결과 route에 키를 싣지 않는다", () => {
  expect(lessonRevealedField()).toEqual({});
  noteLessonAnswer({ outcome: "correct", hintUsed: "show" });
  noteLessonAnswer({ outcome: "correct", hintUsed: "show" });
  expect(lessonRevealedField()).toEqual({ revealedCount: 2 });
});
