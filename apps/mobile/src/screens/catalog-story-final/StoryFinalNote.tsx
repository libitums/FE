import type { ReactNode } from "@lynx-js/react";

import type { AnswerResult } from "../../lib/answer-result";
import { useUiCopy } from "../../lib/ui-copy";
import type { StoryFinalTurn, StoryTraceHint } from "./catalog-story-final.contract";

// 해설 자리 — 맞히면 해설, 틀리면 「Answer: 완성 문장」 한 줄, 따라 쓰는 동안은 바로 알리는 말(QA I7-2: 글자 밖 획 ·
// 틀린 이유 · 놓치고 넘어감). 비어 있어도 한 줄 높이를 지킵니다.
export function StoryFinalNote({
  turn,
  result,
  hint,
}: {
  readonly turn: StoryFinalTurn;
  readonly result: AnswerResult | null;
  readonly hint: StoryTraceHint | null;
}): ReactNode {
  const copy = useUiCopy();
  return (
    <view className="catalog-story-final-note-slot" data-testid="catalog-story-final-note-slot">
      {result === "correct" && turn.correctNote !== null ? (
        <text className="catalog-story-final-note" data-testid="catalog-story-final-note">
          {turn.correctNote}
        </text>
      ) : result === "incorrect" ? (
        <text
          className="catalog-story-final-note catalog-story-final-answer"
          data-testid="catalog-story-final-answer"
        >
          {copy.catalogFinal.correctAnswer(turn.answer)}
        </text>
      ) : hint !== null ? (
        <text
          className="catalog-story-final-note catalog-story-final-trace-hint"
          data-testid="catalog-story-final-trace-hint"
        >
          {copy.catalogStoryFinal.traceHint[hint]}
        </text>
      ) : null}
    </view>
  );
}
