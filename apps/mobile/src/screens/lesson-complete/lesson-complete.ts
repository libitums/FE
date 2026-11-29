// 학습 결과 화면(Figma 65-466)의 순수 어휘입니다. 화면은 이 결과를 그리기만 합니다.
//
// 디자인은 「통과 · 실수 없음」 한 가지뿐입니다. 나머지 둘(실수 있는 통과 · 미통과)은
// 같은 틀에 제목 · 설명만 바꿔 씁니다 — 그 문구는 디자인이 아직 없어 이 모듈이 임시로
// 정한 것입니다.
//
// ⟨2026-09-28⟩ **미통과가 이 틀로 들어왔습니다.** 그전에는 통과만 이 화면이고 미통과는
// 옆의 평가 화면이라, 같은 순간의 두 결과가 **전혀 다른 화면**으로 보였습니다.

import type { UiCopy } from "../../lib/ui-copy.contract";
import type { LessonGradeName } from "../../lib/ui-copy-review.contract";
import type { AnswerResult } from "../../lib/answer-result";
import { catalogPassCriterion } from "../assessment/assessment";
import type { AssessmentVerdict } from "../assessment/assessment";

export function lessonMistakeCount(results: readonly AnswerResult[]): number {
  return results.filter((result) => result !== "correct").length;
}

/**
 * 제목은 세 갈래입니다 — 통과 · 만점 / 통과 · 만점 아님 / 미통과.
 *
 * 미통과가 `LESSON FAILED`인 것은 **결과를 감추지 않기 위해서**입니다. 「다시 해봐요」류로
 * 부드럽게 적으면 통과와 구별되지 않고, 이 화면이 하는 일이 정확히 그 구별입니다.
 *
 * **판정을 먼저 봅니다** — 실수 수로 먼저 가르면 「실수 없는 미통과」가 `PERFECT`로 뜨고,
 * 건너뛴 수가 그 순서를 뒤집지도 않습니다.
 *
 * 갈림의 기준이 실수 수 하나가 아니라 `isPerfectLesson`인 것이 D8입니다 — 건너뛴 문항이
 * 있으면 실수가 0이어도 만점이 아닙니다.
 */
export function lessonCompleteTitle(
  mistakeCount: number,
  verdict: AssessmentVerdict,
  skippedCount: number,
  copy: UiCopy,
  revealedCount = 0,
): string {
  const title = copy.lessonComplete.title;
  if (verdict === "failed") return title.failed;
  return isPerfectLesson(mistakeCount, skippedCount, revealedCount)
    ? title.perfect
    : title.complete;
}

/** 실수 수를 세는 문장은 통과 · 미통과가 같습니다 — 센 것이 같기 때문입니다. */
export function lessonCompleteSubtitle(mistakeCount: number, copy: UiCopy): string {
  return copy.lessonComplete.subtitle(mistakeCount);
}

/**
 * 화면이 뜰 때 한 번 낭독합니다. 영문 제목 대신 판정을 문구표의 UI 언어로 알립니다.
 *
 * **통과 여부를 맨 앞에 둡니다** — 실수 수보다 먼저 알아야 하는 것이 그것이고, 낭독은
 * 앞부터 들립니다.
 */
/**
 * ⚠ **건너뛴 수를 덧붙이는 것은 시각과 낭독이 갈리지 않게 하기 위해서입니다**(WCAG 1.3.1).
 * 제목에 `LESSON COMPLETE!`(만점 아님)가 서는데 낭독이 *"학습 완료, 실수 없음"* 에서
 * 멈추면, **보는 사람과 듣는 사람이 다른 정보**를 받습니다 — 듣는 쪽에만 만점처럼
 * 들립니다.
 *
 * 건너뛴 것이 없으면 덧붙지 않습니다 — 없는 수를 읽어 주지 않습니다.
 */
export function lessonCompleteAnnouncement(
  mistakeCount: number,
  verdict: AssessmentVerdict,
  skippedCount: number,
  copy: UiCopy,
): string {
  const outcome = copy.lessonComplete.outcome[verdict];
  const mistakes = copy.lessonComplete.mistakes(mistakeCount);
  const skipped = copy.lessonComplete.skippedSuffix(skippedCount);
  return `${outcome}, ${mistakes}${skipped}`;
}

/**
 * 흠 없이 끝냈는가입니다. **실수 0과 같은 말이 아닙니다** — 건너뛴 문항이 있으면 실수가
 * 없어도 만점이 아닙니다(D8). 두 수가 다른 것을 세기 때문입니다: 하나는 틀린 횟수,
 * 하나는 **재지 않은** 횟수입니다.
 *
 * ⚠ **부제(`lessonCompleteSubtitle`)는 이 함수를 보지 않습니다.** 그 문장이 세는 것은
 * 실수이고, 건너뛴 문항이 있어도 실수는 정말 0입니다 — 건너뛴 것을 실수로 세면
 * *"YOU MADE 3 MISTAKES"* 가 거짓말이 됩니다. 그래서 화면에 `LESSON COMPLETE!` +
 * `YOU MADE NO MISTAKES IN THIS LESSON` 조합이 설 수 있고, 그것이 참입니다 —
 * 「틀리지는 않았지만 다 풀지도 않았다」.
 *
 * ⟨QA F1-13⟩ 힌트 「정답 보기」로 정답을 보고 맞힌 수(`revealedCount`)도 같은 자리입니다 — 실수는 아니지만 흠 없이 푼 것도
 * 아닙니다. 부제 · 통과 계산은 이 수를 보지 않습니다.
 */
export function isPerfectLesson(
  mistakeCount: number,
  skippedCount: number,
  revealedCount = 0,
): boolean {
  return mistakeCount === 0 && skippedCount === 0 && revealedCount === 0;
}

/** 트로피 카드의 등급 낱말입니다 — 보이는 글자는 문구표 `lessonComplete.gradeName`이 냅니다. */
export type LessonGrade = LessonGradeName;

export type LessonReward = {
  /** 이번 학습으로 얻은 엽전 수입니다(ADR-0116) — 처음 통과만 0보다 큽니다. 0이면 엽전 카드가 서지 않습니다. */
  readonly coinAmount: number;
  /** 트로피 카드의 등급입니다 — `lessonGradeOf`가 첫 시도 정답률로 냅니다(QA F5-4 · F2-3). */
  readonly grade: LessonGrade;
};

/** 등급을 내는 데 쓰는 수입니다. */
export type LessonGradeInput = {
  /** 판정에 쓴 결과입니다 — 다시 풀기로 고친 문항은 이미 `correct`로 들어 있습니다. */
  readonly results: readonly AnswerResult[];
  /** 다시 풀기로 고친 수입니다 — 첫 시도에 맞힌 것이 아니므로 빼고 셉니다. */
  readonly fixedCount?: number;
  /** 정답 보기로 맞힌 수입니다(QA F1-13) — 스스로 맞힌 것이 아니므로 빼고 셉니다. */
  readonly revealedCount?: number;
};

/**
 * 등급은 **첫 시도 정답률**입니다(QA F5-4 · F2-3) — 다시 풀기로 고친 수 · 정답 보기로 맞힌 수를 빼고 센 정답을 판정 문항 수로
 * 나눕니다. 그전에는 상수 `AMAZING`이라 9문항을 틀리고 고쳐 통과해도 같은 등급이었습니다.
 *
 * | 첫 시도 정답률 | 등급 |
 * | 90% 이상 | AMAZING |
 * | 75% 이상 | GREAT |
 * | 60% 이상(통과선) | GOOD |
 * | 그 아래 — 다시 풀기로 통과 | PASSED |
 *
 * 소수 없이 정수로 비교합니다. 채점 문항이 없으면(만점 제목과 같이) AMAZING입니다.
 */
export function lessonGradeOf({
  results,
  fixedCount = 0,
  revealedCount = 0,
}: LessonGradeInput): LessonGrade {
  const total = results.length;
  if (total === 0) return "AMAZING";
  const correct = results.filter((result) => result === "correct").length;
  const earned = Math.max(0, correct - fixedCount - revealedCount);
  if (earned * 10 >= total * 9) return "AMAZING";
  if (earned * 4 >= total * 3) return "GREAT";
  if (earned * 5 >= total * 3) return "GOOD";
  return "PASSED";
}

/** 통과 기준 한 줄에 쓰는 세 수입니다 — 맞힌 수 · 통과에 필요한 수 · 판정한 문항 수. */
export type LessonPassMark = {
  readonly correct: number;
  readonly required: number;
  readonly total: number;
};

/**
 * 통과 기준 한 줄의 세 수입니다(QA F4-3 · F1-15) — 판정과 같은 기준(`catalogPassCriterion`, 60% 올림)을 씁니다.
 * `questionCount`는 판정의 분모(카탈로그는 판정 문항 수, 롤플레이는 건너뛴 턴을 포함한 턴 수)입니다.
 */
export function lessonPassMarkOf(
  results: readonly AnswerResult[],
  questionCount: number,
): LessonPassMark {
  return {
    correct: results.filter((result) => result === "correct").length,
    required: catalogPassCriterion(questionCount).minCorrectCount,
    total: questionCount,
  };
}

/**
 * 엽전 · 성적이 없는 보상의 기본값입니다(엽전 카드가 서지 않습니다). 결과 화면을 그리는 결선은 이 값을 쓰지 않고
 * `lessonGradeOf` · `lessonCoinReward`로 채웁니다 — 화면 단위 시험의 기본 보상입니다.
 */
export const lessonRewardPlaceholder: LessonReward = { coinAmount: 0, grade: "AMAZING" };
