// 레슨 하나 동안만 사는 기억들을 한 자리에서 비웁니다 — 말하기 건너뜀(ADR-0206) · 정답 보기 수(QA F1-13). 레슨 결선의
// `clearSession`이 부릅니다 — 한쪽만 비우는 자리가 생기지 않게 한 함수로 묶습니다.

import { clearLessonRevealedAnswers, lessonRevealedAnswerCount } from "./lesson-revealed-answers";
import { clearLessonSpeakingSkip } from "./lesson-speaking-skip";

export function clearLessonMemory(): void {
  clearLessonSpeakingSkip();
  clearLessonRevealedAnswers();
}

/** 결과 route에 싣는 정답 보기 수입니다 — 0이면 키를 싣지 않습니다(없으면 0, `review`와 같은 갈래). */
export function lessonRevealedField(): { readonly revealedCount?: number } {
  const count = lessonRevealedAnswerCount();
  return count === 0 ? {} : { revealedCount: count };
}
