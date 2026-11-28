import { describe, expect, test, vi } from "vitest";

import { bundledCatalogInput } from "../lib/episode-bundled";
import { buildEpisodeCatalog } from "../lib/episode-catalog";
import { translationsOf } from "../lib/episode-content";
import type { Episode, LearningItem } from "../lib/episode-content.model";
import { localizeEpisode } from "../lib/episode-localize";
import type { UiLanguage } from "../lib/ui-copy.contract";
import { translateToEnItemOf } from "./catalog-choice-map";
import { opt, portOf, t } from "./catalog-screens.test-support";

// `unit` 계층(QA F3-1 · I7-1): 뜻 고르기(TRANSLATE_TO_EN) 보기는 보기의 영어 칸(`en`)을 쓴다 — 번역표가 그 칸을
// 화면 언어로 바꾸므로 보기도 그 언어로 선다. 번역이 없는 낱말은 영어로 남는다(대체).

// 고정본이 아닌 실제 내장 콘텐츠(번역표 포함)를 봅니다.
vi.unmock("../lib/episode-bundled");

type TranslateItem = Extract<LearningItem, { type: "TRANSLATE_TO_EN" }>;

const itemOf = (options: TranslateItem["options"]): TranslateItem =>
  ({
    id: "S6-04",
    event: "R",
    type: "TRANSLATE_TO_EN",
    ref: "voca:x",
    prompt: { ko: "무슨 뜻인가요?", en: "What does this mean?" },
    feedback: { correct: { ko: "맞아요", en: "Right" } },
    stimulus: { text: t("찾다", "chatda") },
    options,
  }) as unknown as TranslateItem;

function questionOf(item: TranslateItem) {
  const mapped = translateToEnItemOf(item, portOf());
  if (mapped.kind !== "word-choice") throw new Error(`unexpected kind ${mapped.kind}`);
  return mapped.question;
}

const translateItemsOf = (episode: Episode): TranslateItem[] =>
  episode.units
    .flatMap((unit) => unit.items)
    .filter((item): item is TranslateItem => item.type === "TRANSLATE_TO_EN");

/** 번들에서 뜻 고르기가 있는 에피소드들에 같은 파일의 번역표를 입힌 것입니다(받아 둔 번역 파일이 하는 일). */
function bundledEpisodes(): Episode[] {
  const catalog = buildEpisodeCatalog({
    bundled: bundledCatalogInput,
    cache: { manifest: null, episodes: {} },
  });
  return catalog.flatMap((entry) => {
    if (entry.status !== "ready" || translateItemsOf(entry.episode).length === 0) return [];
    const wire = bundledCatalogInput.episodes[entry.id] as { translations?: unknown } | undefined;
    const { translations } = translationsOf(wire?.translations);
    return translations === undefined ? [] : [{ ...entry.episode, translations }];
  });
}

describe("translateToEnItemOf — 보기 번역", () => {
  test("TL1. 보기 글자는 `en` 칸에서 온다(번역된 칸이면 번역이 선다)", () => {
    const item = itemOf([
      opt("o1", "look for", true, "buscar"),
      opt("o2", "close", false, "cerca"),
    ]);
    expect(questionOf(item).choices).toEqual(["buscar", "cerca"]);
  });

  test("TL2. `en` 칸이 없으면 `ko` 칸의 영어로 선다", () => {
    const item = itemOf([opt("o1", "look for", true), opt("o2", "close", false)]);
    expect(questionOf(item).choices).toEqual(["look for", "close"]);
  });

  test("TL3. 측정 원문(choicesSource)은 번역과 상관없이 콘텐츠 영어 원문이다", () => {
    const item = itemOf([
      opt("o1", "look for", true, "buscar"),
      opt("o2", "close", false, "cerca"),
    ]);
    expect(questionOf(item).choicesSource).toEqual(["look for", "close"]);
  });

  test.each<UiLanguage>(["vi", "id", "es", "ja", "zh-TW", "th", "my"])(
    "TL4. 번들 에피소드를 %s로 입히면 번역표에 있는 보기는 그 언어로, 없는 보기는 영어로 선다",
    (language) => {
      const episodes = bundledEpisodes();
      expect(episodes.length).toBeGreaterThan(0);
      for (const episode of episodes) expectLocalizedChoices(episode, language);
    },
  );
});

function expectLocalizedChoices(episode: Episode, language: UiLanguage): void {
  const table = episode.translations?.[language as keyof typeof episode.translations] ?? {};
  const source = translateItemsOf(episode);
  const localized = translateItemsOf(localizeEpisode(episode, language));
  expect(source.length).toBeGreaterThan(0);
  localized.forEach((item, index) => {
    const expected = (source[index]?.options ?? []).map((option) => {
      const en = option.en ?? option.ko;
      return table[en] ?? en;
    });
    expect(questionOf(item).choices).toEqual(expected);
  });
  const translated = source
    .flatMap((item) => item.options)
    .filter((option) => option.en !== undefined && table[option.en] !== undefined);
  expect(translated.length).toBeGreaterThan(0);
}
