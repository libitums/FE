import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { expect, test } from "vitest";

import { catalogCutViewsOf } from "../screens/catalog-cover/catalog-cover";
import type { CatalogCutPort } from "../screens/catalog-cover/catalog-cover.contract";
import { decodeEpisode } from "./episode-content";
import type { Episode } from "./episode-content";
import { localizeEpisode } from "./episode-localize";

// `integration` 계층(QA2-G): 실제 내장 u01 바이트에 `names_en`과 번역 항목을 더해 → 디코더 → 현지화 →
// 표지 컷 화면 모델까지 잇습니다. 화자 이름이 UI 언어로 서는지 봅니다.

const port: CatalogCutPort = {
  imageUrlOf: () => null,
  fill: (text) => text,
  audioTimingOf: () => null,
};

function u01(): Episode {
  const wire = JSON.parse(
    readFileSync(resolve(__dirname, "../../content/episodes/u01-water.json"), "utf8"),
  ) as Record<string, any>;
  wire["names_en"] = { 점원: "Clerk", "편의점 점원": "Convenience store clerk" };
  wire["translations"]["zh-TW"] = { ...wire["translations"]["zh-TW"], Clerk: "店員" };
  const result = decodeEpisode(wire);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.episode;
}

const speakers = (episode: Episode) =>
  catalogCutViewsOf(episode.prologue, port).flatMap((view) =>
    view.kind === "line" && view.speaker.kind === "named" ? [view.speaker.name] : [],
  );

test("NI1. 영어 · 번체: 표지 컷 화자가 영어 이름 · 번역 이름이고 상대 이름도 바뀐다", () => {
  const episode = u01();
  expect(speakers(episode)).toContain("점원");
  const en = localizeEpisode(episode, "en");
  // 표에 없는 화자(「앞손님」)는 그대로입니다.
  expect(new Set(speakers(en))).toEqual(new Set(["Clerk", "앞손님"]));
  expect(en.counterpart).toBe("Convenience store clerk");
  const zh = localizeEpisode(episode, "zh-TW");
  expect(new Set(speakers(zh))).toEqual(new Set(["店員", "앞손님"]));
  expect(zh.counterpart).toBe("Convenience store clerk");
});
