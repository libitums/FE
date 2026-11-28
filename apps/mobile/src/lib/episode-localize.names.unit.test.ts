import { expect, test } from "vitest";

import type { CatalogEntry } from "./episode-catalog";
import type { Episode } from "./episode-content.model";
import { localizeCatalog, localizeEpisode } from "./episode-localize";

// `unit` 계층: 화자 이름(QA2-G) — 한국어 이름 → `namesEn`의 영어 이름 → 그 언어 번역표.

const NAMES = {
  점원: "Clerk",
  "편의점 점원": "Convenience store clerk",
  "안내 방송": "Announcement",
};
const ZH = { "zh-TW": { Clerk: "店員", "Convenience store clerk": "便利商店店員", water: "水" } };

function episodeOf(
  namesEn: Record<string, string> | undefined,
  translations?: Episode["translations"],
): Episode {
  return {
    id: "u99-unit",
    schema: "delivery-2",
    title: "물 사기",
    titleEn: "Buying water",
    counterpart: "편의점 점원",
    prologue: [
      { kind: "speech", index: 1, speaker: "점원", line: { ko: "네?", en: "Sorry?" } },
      { kind: "monologue", index: 2, speaker: "플레이어", line: { ko: "물", en: "water" } },
    ],
    units: [
      {
        id: "INT",
        story: {
          chat: {
            counterpart: "점원",
            turns: [{ kind: "message", speaker: "점원", line: { ko: "네" } }],
          },
          call: {
            counterpart: "점원",
            lines: [
              { kind: "caller", label: "점원", line: { ko: "네" } },
              { kind: "background", label: "안내 방송", line: { ko: "삐" } },
            ],
          },
        },
        items: [{ tiles: [{ ko: "네", speaker: "counterpart" }] }],
      },
    ],
    finalTest: {
      id: "RP",
      items: [{ story: { lead: [{ speaker: "점원", line: { ko: "네" } }] } }],
    },
    ...(namesEn === undefined ? {} : { namesEn }),
    ...(translations === undefined ? {} : { translations }),
  } as unknown as Episode;
}

type Loose = Record<string, any>;

test("LN1. 영어 화면: 이름 칸(speaker · counterpart · label)이 영어 이름이 된다", () => {
  const out = localizeEpisode(episodeOf(NAMES), "en") as unknown as Loose;
  expect(out.counterpart).toBe("Convenience store clerk");
  expect(out.prologue[0].speaker).toBe("Clerk");
  const story = out.units[0].story;
  expect(story.chat.counterpart).toBe("Clerk");
  expect(story.chat.turns[0].speaker).toBe("Clerk");
  expect(story.call.lines.map((line: Loose) => line.label)).toEqual(["Clerk", "Announcement"]);
  expect(out.finalTest.items[0].story.lead[0].speaker).toBe("Clerk");
});

test("LN2. 번역표가 있는 언어: 영어 이름을 다시 그 언어로, 표에 없는 이름은 영어 이름", () => {
  const out = localizeEpisode(episodeOf(NAMES, ZH), "zh-TW") as unknown as Loose;
  expect(out.counterpart).toBe("便利商店店員");
  expect(out.prologue[0].speaker).toBe("店員");
  expect(out.units[0].story.call.lines[1].label).toBe("Announcement");
  expect(out.prologue[1].line.en).toBe("水");
});

test("LN3. 「나」 화자 · 역할 값(counterpart/player) · 표에 없는 이름 · 한국어 줄은 그대로", () => {
  const out = localizeEpisode(episodeOf(NAMES), "en") as unknown as Loose;
  expect(out.prologue[1].speaker).toBe("플레이어");
  expect(out.units[0].items[0].tiles[0].speaker).toBe("counterpart");
  expect(out.title).toBe("물 사기");
  expect(out.prologue[0].line).toEqual({ ko: "네?", en: "Sorry?" });
});

test("LN4. 이름 표가 없으면 영어 화면은 같은 객체, 입력은 바뀌지 않는다", () => {
  const without = episodeOf(undefined);
  expect(localizeEpisode(without, "en")).toBe(without);
  const source = episodeOf(NAMES, ZH);
  const before = JSON.stringify(source);
  localizeEpisode(source, "zh-TW");
  localizeEpisode(source, "en");
  expect(JSON.stringify(source)).toBe(before);
});

test("LN5. 카탈로그 영어: 이름 표가 있는 항목만 바꾸고, 바꿀 것이 없으면 같은 카탈로그", () => {
  const entry = (episode: Episode): CatalogEntry => ({
    status: "ready",
    id: episode.id,
    order: 1,
    title: "물 사기",
    version: "1",
    source: "bundled",
    episode,
    warnings: [],
  });
  const plain: CatalogEntry[] = [entry(episodeOf(undefined))];
  expect(localizeCatalog(plain, "en")).toBe(plain);
  const named: CatalogEntry[] = [entry(episodeOf(NAMES))];
  const out = localizeCatalog(named, "en");
  expect(out).toBe(localizeCatalog(named, "en"));
  const ready = out[0];
  expect(ready?.status === "ready" && ready.episode.counterpart).toBe("Convenience store clerk");
});
