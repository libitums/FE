import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@lynx-js/react/testing-library";

import { UiCopyContext, uiCopyFor } from "../../lib/ui-copy";
import type { UiLanguage } from "../../lib/ui-copy.contract";
import { LessonCompleteScreen } from "./LessonCompleteScreen";
import type { LessonGrade } from "./lesson-complete";
import { lessonRewardPlaceholder } from "./lesson-complete";
import type { LessonCompleteScreenProps } from "./lesson-complete-screen-props";

// `ui` 계층(QA F1-15 · F5-4): 미통과 결과의 통과 기준 한 줄 · 등급 카드의 네 낱말.

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubAnnounce(): string[] {
  const contents: string[] = [];
  vi.stubGlobal("NativeModules", {
    LynxAccessibilityModule: {
      accessibilityAnnounce: (args: { content: string }, callback: (result: unknown) => void) => {
        contents.push(args.content);
        callback("announced");
      },
    },
  });
  return contents;
}

function fixture(overrides: Partial<LessonCompleteScreenProps> = {}): LessonCompleteScreenProps {
  return {
    results: ["correct", "incorrect"],
    skippedCount: 0,
    verdict: "failed",
    streakDays: 0,
    trophyCount: 0,
    reward: lessonRewardPlaceholder,
    onExit: vi.fn(),
    onRetry: vi.fn(),
    ...overrides,
  };
}

test("LCP1. 2턴 마무리 테스트를 하나 틀려 미통과면 기준 줄이 「2 of 2」를 알리고 낭독도 그 줄을 읽는다(QA F1-15)", () => {
  const announced = stubAnnounce();
  render(
    <LessonCompleteScreen {...fixture({ passMark: { correct: 1, required: 2, total: 2 } })} />,
  );
  expect(screen.getByTestId("lesson-complete-screen-title")).toHaveTextContent("LESSON FAILED");
  expect(screen.getByTestId("lesson-complete-pass-mark")).toHaveTextContent(
    "To pass, you need 2 of 2 right. You got 1.",
  );
  expect(announced).toEqual([
    "Lesson not passed, 1 mistake. To pass, you need 2 of 2 right. You got 1.",
  ]);
});

test("LCP2. 통과면 기준 줄이 서지 않는다", () => {
  stubAnnounce();
  render(
    <LessonCompleteScreen
      {...fixture({
        verdict: "passed",
        results: ["correct", "correct"],
        passMark: { correct: 2, required: 2, total: 2 },
      })}
    />,
  );
  expect(screen.queryByTestId("lesson-complete-pass-mark")).not.toBeInTheDocument();
});

test("LCP3. 기준을 넘기지 않으면 미통과에도 줄이 서지 않는다(지금 화면 그대로)", () => {
  stubAnnounce();
  render(<LessonCompleteScreen {...fixture()} />);
  expect(screen.queryByTestId("lesson-complete-pass-mark")).not.toBeInTheDocument();
});

test.each<[UiLanguage, LessonGrade, string]>([
  ["en", "PASSED", "PASSED"],
  ["en", "GREAT", "GREAT"],
  ["es", "GOOD", "BIEN"],
  ["vi", "PASSED", "ĐẠT"],
  ["zh-TW", "GREAT", "很棒"],
])("LCP4. %s 등급 카드는 %s를 「%s」로 그린다(QA F5-4)", (language, grade, name) => {
  stubAnnounce();
  render(
    <UiCopyContext.Provider value={uiCopyFor(language)}>
      <LessonCompleteScreen
        {...fixture({ verdict: "passed", results: ["correct"], reward: { coinAmount: 0, grade } })}
      />
    </UiCopyContext.Provider>,
  );
  expect(screen.getByTestId("lesson-complete-screen-reward-grade")).toHaveTextContent(name);
});
