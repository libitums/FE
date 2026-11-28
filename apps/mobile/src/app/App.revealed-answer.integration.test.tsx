import { afterEach, expect, test } from "vitest";
import { fireEvent, screen, within } from "@lynx-js/react/testing-library";

import {
  boot,
  flush,
  lessonPlan,
  resetApp,
  tapNode,
  title,
} from "./test-helpers/episode-format-harness";
import { solveActivity, solveSyllable } from "./test-helpers/episode-format-solvers";

// `integration` 계층(QA F1-13): 힌트 「정답 보기」로 정답을 본 뒤 맞힌 문항이 있는 레슨은 실수가 없어도 결과 제목이
// `PERFECT LESSON!`이 아니다. 문항 보고(hintUsed) → 레슨 집계 → 결과 route → 결과 화면이 실제 앱 트리에서 이어지는지
// 봅니다(하네스 내장 튜토리얼 u00 S4의 음절 조립). 대역은 경계뿐입니다.

afterEach(resetApp);

const u00 = "u00-tutorial";

async function solveS4(revealFirstSyllable: boolean): Promise<void> {
  tapNode(u00, "S4");
  const plan = lessonPlan(u00, "S4");
  const at = plan.activities.findIndex((activity) => activity.form === "syllable-build");
  const activity = plan.activities[at];
  if (activity?.form !== "syllable-build") throw new Error("no syllable-build");
  const last = (index: number) => index === plan.activities.length - 1;
  plan.activities
    .slice(0, at)
    .forEach((earlier, index) => solveActivity(earlier, true, last(index)));
  activity.questions.forEach((question, index) => {
    if (index === 0 && revealFirstSyllable) {
      fireEvent.tap(screen.getByTestId("assembled-hint-button"), {});
      fireEvent.tap(
        within(screen.getByTestId("ui-lynx-bottom-sheet-action-show")).getByTestId(
          "ui-lynx-button",
        ),
        {},
      );
    }
    solveSyllable(question, true);
  });
  plan.activities
    .slice(at + 1)
    .forEach((later, index) => solveActivity(later, true, last(at + 1 + index)));
  await flush();
}

test("RV1. 정답 보기로 맞힌 문항이 있으면 실수 없이 통과해도 결과 제목은 LESSON COMPLETE!다", async () => {
  await boot({ [u00]: ["intro", "S1", "S2", "S3"] });
  await solveS4(true);

  expect(title()).toHaveTextContent("LESSON COMPLETE!");
  expect(screen.getByTestId("lesson-complete-screen-subtitle")).toHaveTextContent(
    "YOU MADE NO MISTAKES IN THIS LESSON",
  );
});

test("RV2. 힌트 없이 모두 맞히면 그대로 PERFECT LESSON!이다", async () => {
  await boot({ [u00]: ["intro", "S1", "S2", "S3"] });
  await solveS4(false);

  expect(title()).toHaveTextContent("PERFECT LESSON!");
});
