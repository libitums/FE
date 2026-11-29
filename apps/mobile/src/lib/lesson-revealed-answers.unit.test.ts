import { afterEach, expect, test } from "vitest";

import {
  clearLessonRevealedAnswers,
  lessonRevealedAnswerCount,
  noteLessonAnswer,
} from "./lesson-revealed-answers";

// `unit` 계층(QA F1-13): 레슨 하나 동안 「정답 보기」 힌트를 쓰고 맞힌 문항 수를 셉니다 — 결과 화면의 만점 판정이 봅니다.

afterEach(clearLessonRevealedAnswers);

test("RA1. 정답 보기를 쓰고 맞힌 문항만 센다", () => {
  noteLessonAnswer({ outcome: "correct", hintUsed: "show" });
  noteLessonAnswer({ outcome: "correct", hintUsed: "listen" });
  noteLessonAnswer({ outcome: "correct" });
  noteLessonAnswer({ outcome: "incorrect", hintUsed: "show" });
  noteLessonAnswer({ outcome: "skipped" });
  expect(lessonRevealedAnswerCount()).toBe(1);
});

test("RA2. 레슨이 새로 시작되면(비움) 0부터 다시 센다", () => {
  noteLessonAnswer({ outcome: "correct", hintUsed: "show" });
  clearLessonRevealedAnswers();
  expect(lessonRevealedAnswerCount()).toBe(0);
});
