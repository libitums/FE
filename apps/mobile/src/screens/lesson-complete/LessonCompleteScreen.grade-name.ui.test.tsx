import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@lynx-js/react/testing-library";

import { UiCopyContext, uiCopyFor } from "../../lib/ui-copy";
import type { UiLanguage } from "../../lib/ui-copy.contract";
import { LessonCompleteScreen } from "./LessonCompleteScreen";

// `ui` 계층(QA F3-2 · I3-1): 결과 화면 등급 카드의 「AMAZING」이 화면 언어 문구표로 선다 — 영어는 받은 값 그대로.

beforeEach(() => {
  vi.stubGlobal("NativeModules", {
    LynxAccessibilityModule: {
      accessibilityAnnounce: (_args: unknown, callback: (result: unknown) => void) =>
        callback("announced"),
    },
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test.each<[UiLanguage, string, string]>([
  ["en", "AMAZING", "Grade AMAZING"],
  ["vi", "TUYỆT VỜI", "Hạng TUYỆT VỜI"],
  ["id", "LUAR BIASA", "Nilai LUAR BIASA"],
  ["es", "INCREÍBLE", "Nota INCREÍBLE"],
  ["ja", "すばらしい", "評価 すばらしい"],
  ["th", "ยอดเยี่ยม", "ระดับ ยอดเยี่ยม"],
  ["my", "ထူးချွန်", ""],
  ["zh-TW", "太棒了", "等級 太棒了"],
])(
  "LC-G1. %s 화면에서 등급 카드는 「%s」로 서고 이름도 그 낱말을 읽는다",
  (language, name, label) => {
    render(
      <UiCopyContext.Provider value={uiCopyFor(language)}>
        <LessonCompleteScreen
          results={["correct"]}
          skippedCount={0}
          verdict="passed"
          streakDays={0}
          trophyCount={0}
          reward={{ coinAmount: 0, grade: "AMAZING" }}
          coinCount={0}
          onExit={vi.fn()}
        />
      </UiCopyContext.Provider>,
    );

    const card = screen.getByTestId("lesson-complete-screen-reward-grade");
    expect(card).toHaveTextContent(name);
    const read = card.getAttribute("accessibility-label") ?? "";
    expect(read).toContain(name);
    if (label !== "") expect(read).toBe(label);
  },
);
