import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, expect, test, vi } from "vitest";
import { screen } from "@lynx-js/react/testing-library";

import { uiLanguageStorageKey } from "../lib/ui-language";
import type { UiLanguage } from "../lib/ui-copy.contract";
import { resetApp, tapChoice, tapId, tapNode } from "./test-helpers/episode-format-harness";
import { solveActivity } from "./test-helpers/episode-format-solvers";
import { bootItemAudioApp, lessonPlanWith } from "./test-helpers/item-audio-harness";

// `integration` 계층(QA F3-1 · I7-1): 화면 언어가 영어 밖이면 뜻 고르기(TRANSLATE_TO_EN) 보기가 실제 내장 번역표의 그
// 언어로 서는가를 App 한 트리로 봅니다 — 콘텐츠 → 번역 입히기 → 문항 매핑 → 보기 화면. 고정본에는 번역표가 없어 실제
// 내장본으로 되돌립니다. 대역은 경계뿐입니다(저장소 · 소리 · 파일 모듈 · fetch).
vi.mock("../lib/episode-bundled", async () => vi.importActual("../lib/episode-bundled"));

afterEach(resetApp);

const U01 = "u01-water";
const body = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "../../content/episodes/u01-water.json"), "utf8"),
) as {
  readonly steps: readonly {
    readonly id: string;
    readonly items: readonly { readonly type: string; readonly options?: { en?: string }[] }[];
  }[];
  readonly translations: Readonly<Record<string, Readonly<Record<string, string>>>>;
};

/** 뜻 고르기가 있는 첫 단계와 그 단계 앞 단계들입니다. */
const stepIndex = body.steps.findIndex((step) =>
  step.items.some((item) => item.type === "TRANSLATE_TO_EN"),
);
const step = body.steps[stepIndex]!;
const before = body.steps.slice(0, stepIndex).map((candidate) => candidate.id);

const label = (index: number): string =>
  screen.getByTestId(`ui-lynx-option-selector-label-choice-${index}`).textContent ?? "";

test.each<UiLanguage>(["es", "id", "ja", "zh-TW", "vi"])(
  "ICT1. %s 화면에서 뜻 고르기 보기는 내장 번역표의 그 언어 낱말이다",
  async (language) => {
    const table = body.translations[language] ?? {};
    await bootItemAudioApp({
      progress: { [U01]: ["intro", ...before] },
      seed: { [uiLanguageStorageKey]: language },
    });
    const plan = lessonPlanWith(U01, step.id);
    // 영어 계획에서 뜻 고르기 문항의 자리를 찾습니다(보기 원문 = 콘텐츠 영어).
    const english = new Set(
      step.items
        .filter((item) => item.type === "TRANSLATE_TO_EN")
        .flatMap((item) => item.options?.map((option) => option.en ?? "") ?? []),
    );
    const at = plan.activities.findIndex(
      (activity) =>
        activity.form === "word-choice" &&
        activity.questions.some((question) => question.choices.every((c) => english.has(c))),
    );
    expect(at).toBeGreaterThanOrEqual(0);
    const activity = plan.activities[at]!;
    if (activity.form !== "word-choice") throw new Error("not word-choice");
    const q = activity.questions.findIndex((question) =>
      question.choices.every((c) => english.has(c)),
    );
    expect(q).toBeGreaterThanOrEqual(0);

    tapNode(U01, step.id);
    plan.activities.slice(0, at).forEach((previous) => solveActivity(previous, true, false));
    for (const question of activity.questions.slice(0, q)) {
      tapChoice(question.answerIndex);
      tapId(question.culture === undefined ? "learning-shell-advance" : "learning-shell-action");
    }

    const expected = activity.questions[q]!.choices.map((english) => table[english] ?? english);
    expect(expected.some((text, index) => text !== activity.questions[q]!.choices[index])).toBe(
      true,
    );
    expected.forEach((text, index) => expect(label(index)).toBe(text));
  },
);
