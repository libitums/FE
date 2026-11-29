import type { ReactNode } from "@lynx-js/react";

import cross from "@libitums/icons/lynx/cross";
import tick from "@libitums/icons/lynx/tick";
import { color } from "@libitums/design-tokens";

import { useUiCopy } from "../../lib/ui-copy";
import type { UiCopy } from "../../lib/ui-copy.contract";
import type { AssessmentVerdict } from "../assessment/assessment";
import type { LessonPassMark } from "./lesson-complete";
import type { LessonReviewSummary } from "./lesson-complete-screen-props";

import "./lesson-complete-review.css";

// 틀린 문제를 다시 풀고 온 결과 화면의 조각입니다(ADR-0058 ⟨2026-10-30⟩, 시안 F6 · F7) — 제목 · 설명 줄의 글과, 설명 아래
// 문항별 점 줄(푼 순서 · 고침 ✓ · 놓침 ✗) · 미통과의 기준 줄입니다. 상태가 없습니다.

/**
 * 다시 풀고 온 결과의 제목입니다 — 통과는 만점 표기 없이 `LESSON COMPLETE!`. 미통과는 **하나 모자랄 때만** `SO CLOSE!`이고
 * 그보다 멀면 `LESSON FAILED`입니다(QA F8-2 — 하나도 못 고쳐 한참 모자란데 「거의 다 왔어요」가 섰습니다).
 */
export function lessonReviewTitle(
  verdict: AssessmentVerdict,
  review: LessonReviewSummary,
  copy: UiCopy,
): string {
  if (verdict !== "failed") return copy.lessonComplete.title.complete;
  return review.remainingToPass === 1
    ? copy.lessonComplete.review.soClose
    : copy.lessonComplete.title.failed;
}

/** 점 줄 한 행의 점 수입니다 — 넘으면 다음 행으로 끊습니다(사용자 결정 2026-10-30). */
export const lessonReviewDotsPerRow = 10;

function rowsOf<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let start = 0; start < items.length; start += size)
    rows.push(items.slice(start, start + size));
  return rows;
}

function fixedCountOf(review: LessonReviewSummary): number {
  return review.outcomes.filter((outcome) => outcome === "fixed").length;
}

/** 설명 줄입니다 — `YOU FIXED 2 OF 3 MISTAKES`. */
export function lessonReviewSubtitle(review: LessonReviewSummary, copy: UiCopy): string {
  return copy.lessonComplete.review.fixedOf(fixedCountOf(review), review.outcomes.length);
}

/** 미통과 아래 기준 줄의 글입니다 — 다시 풀고 왔으면 다시 하자는 말까지 붙습니다. 기준이 없거나 통과면 `null`. */
export function lessonPassMarkLine(
  verdict: AssessmentVerdict,
  passMark: LessonPassMark | undefined,
  reviewed: boolean,
  copy: UiCopy,
): string | null {
  if (verdict !== "failed" || passMark === undefined) return null;
  const { correct, required, total } = passMark;
  return reviewed
    ? copy.lessonComplete.review.neededMore(correct, required, total)
    : copy.lessonComplete.passMark(correct, required, total);
}

/** 다시 도전 결과의 낭독입니다 — 보이는 셋(판정 · 고친 수 · 기준 줄)을 같은 순서로 읽습니다(WCAG 1.3.1). */
export function lessonReviewAnnouncement(
  review: LessonReviewSummary,
  verdict: AssessmentVerdict,
  copy: UiCopy,
  passMark?: LessonPassMark,
): string {
  const line = lessonPassMarkLine(verdict, passMark, true, copy);
  return [
    copy.lessonComplete.outcome[verdict],
    copy.lessonComplete.review.dotsLabel(fixedCountOf(review), review.outcomes.length),
    ...(line === null ? [] : [line]),
  ].join(". ");
}

export function LessonCompleteReviewSummary({
  review,
  verdict,
  passMark,
}: {
  readonly review: LessonReviewSummary;
  readonly verdict: AssessmentVerdict;
  readonly passMark?: LessonPassMark;
}): ReactNode {
  const copy = useUiCopy();
  const fixed = fixedCountOf(review);
  const needed = lessonPassMarkLine(verdict, passMark, true, copy);
  return (
    <>
      {/* 점 줄은 한 요소로 묶어 수를 낭독합니다 — 점 하나하나는 장식입니다. */}
      <view
        className="lesson-complete-review-dots"
        data-testid="lesson-complete-review-dots"
        accessibility-element={true}
        accessibility-label={copy.lessonComplete.review.dotsLabel(fixed, review.outcomes.length)}
      >
        {rowsOf(review.outcomes, lessonReviewDotsPerRow).map((row, rowIndex) => (
          <view
            key={String(rowIndex)}
            className="lesson-complete-review-dots-row"
            data-testid="lesson-complete-review-dots-row"
          >
            {row.map((outcome, index) => (
              <view
                key={`${String(index)}:${outcome}`}
                className={`lesson-complete-review-dot lesson-complete-review-dot-${outcome}`}
                data-testid="lesson-complete-review-dot"
                data-outcome={outcome}
              >
                <svg
                  className="lesson-complete-review-dot-icon"
                  content={outcome === "fixed" ? tick : cross}
                  current-color={outcome === "fixed" ? color.white : color.feedback.incorrect}
                />
              </view>
            ))}
          </view>
        ))}
      </view>
      {/* 기준 줄은 고친 수와 같은 기준(통과에 필요한 수 · 맞힌 수)으로 적습니다(QA F4-3) — 「1개 모자람」만 적으면 「8개 중 1개
          고침」 옆에서 서로 어긋나 읽혔습니다. */}
      {needed === null ? null : (
        <text className="lesson-complete-review-needed" data-testid="lesson-complete-review-needed">
          {needed}
        </text>
      )}
    </>
  );
}
