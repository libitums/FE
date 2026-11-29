// 레슨 하나 동안 힌트 「정답 보기」(ADR-0153)를 쓰고 맞힌 문항 수입니다(QA F1-13). 결과 화면의 만점 판정만 봅니다 — 실수가
// 아니므로 통과 계산 · 실수 수 · 다시 풀기에는 들어가지 않습니다. 레슨이 새로 시작되거나 끝나면(`clearSession`) 비웁니다.
// 실행 동안만 삽니다(저장하지 않음) — `lesson-speaking-skip.ts`와 같은 갈래입니다.
//
// 「정답 듣기」(`listen`)는 세지 않습니다 — 그것을 만점에서 뺄지는 판정 기준을 바꾸는 일이라 시안 결정을 기다립니다.

import type { ItemAnswerReport } from "./item-answer";

let revealed = 0;

/** 일반 학습(다시 풀기가 아닌) 문항의 첫 판정 보고를 받습니다. 정답 보기를 쓰고 맞혔으면 셉니다. */
export function noteLessonAnswer(report: Pick<ItemAnswerReport, "outcome" | "hintUsed">): void {
  if (report.hintUsed === "show" && report.outcome === "correct") revealed += 1;
}

export function lessonRevealedAnswerCount(): number {
  return revealed;
}

/** 레슨이 새로 시작되거나 끝날 때 비웁니다. */
export function clearLessonRevealedAnswers(): void {
  revealed = 0;
}
