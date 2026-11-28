import { afterEach, expect, test, vi } from "vitest";
import { render, screen } from "@lynx-js/react/testing-library";

import { LessonCompleteScreen } from "./LessonCompleteScreen";
import { lessonRewardPlaceholder } from "./lesson-complete";

// `ui` 계층(QA F1-13): 힌트 「정답 보기」로 정답을 보고 맞힌 문항이 있으면 실수가 없어도 `PERFECT LESSON!`이 아니다.
// 부제는 실수를 세므로 그대로 「실수 없음」이다.

afterEach(() => {
  vi.unstubAllGlobals();
});

const base = {
  results: ["correct", "correct", "correct"] as const,
  skippedCount: 0,
  verdict: "passed" as const,
  streakDays: 1,
  trophyCount: 0,
  reward: lessonRewardPlaceholder,
  onExit: vi.fn(),
};

test("[LCS-H1] 정답을 보고 맞힌 문항이 하나라도 있으면 제목은 LESSON COMPLETE!다", () => {
  render(<LessonCompleteScreen {...base} revealedCount={1} />);

  expect(screen.getByTestId("lesson-complete-screen-title")).toHaveTextContent("LESSON COMPLETE!");
  expect(screen.getByTestId("lesson-complete-screen-subtitle")).toHaveTextContent(
    "YOU MADE NO MISTAKES IN THIS LESSON",
  );
});

test("[LCS-H2] 정답을 본 문항이 없으면(기본) 실수 없는 통과는 PERFECT LESSON!이다", () => {
  render(<LessonCompleteScreen {...base} />);

  expect(screen.getByTestId("lesson-complete-screen-title")).toHaveTextContent("PERFECT LESSON!");
});
