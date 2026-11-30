import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, test } from "vitest";

import { parseMission, validateMission } from "./mission-definition.ts";

// 미션 파일(정본)이 계약을 지나고, 목표 표현 · 진입 대사가 실제 에피소드 콘텐츠에 있는지 봅니다. 콘텐츠의 id가 바뀌면 여기서 빨개집니다.

const at = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));
const missionsDir = at("./missions/");
const episodesDir = at("../../../../mobile/content/episodes/");
const castSql = readFileSync(
  at("../../migrations/20261111120000_companion_cast_memory.sql"),
  "utf8",
);

const files = readdirSync(missionsDir)
  .filter((name) => name.endsWith(".json"))
  .sort();
const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

type Episode = {
  unit_id: string;
  dialogue: { role: string; text: { ko: string; roman: string; en: string } }[];
  patterns?: { id: string; ko: string; gloss_en: string }[];
  words?: { id: string; ko: string; gloss_en: string }[];
};

describe("미션 파일", () => {
  test("MF1. 미션은 열 개다 — 2 ~ 10화에 하나씩(0화 튜토리얼 없음), 캐스트 넷(윤경 · 미나 · 도윤 · 재민) · 단역은 바탕 칸 없음", () => {
    expect(files).toEqual([
      "u01-water.json",
      "u02-checkin.json",
      "u03-mina.json",
      "u04-directions.json",
      "u05-baekban.json",
      "u06-cafe.json",
      "u07-jaemin.json",
      "u08-umbrella.json",
      "u09-subway.json",
      "u10-laundry.json",
    ]);
    const cast = Object.fromEntries(
      files.map((name) => {
        const mission = parseMission(read(`${missionsDir}${name}`));
        return [mission.id, mission.counterpart.characterId ?? null];
      }),
    );
    expect(cast).toEqual({
      "u01-water": null,
      "u02-checkin": "yoonkyung",
      "u03-mina": "mina",
      "u04-directions": "doyun",
      "u05-baekban": null,
      "u06-cafe": "doyun",
      "u07-jaemin": "jaemin",
      "u08-umbrella": "jaemin",
      "u09-subway": null,
      "u10-laundry": null,
    });
    for (const name of files) {
      const { counterpart } = parseMission(read(`${missionsDir}${name}`));
      expect(counterpart.base === undefined, name).toBe(counterpart.characterId === undefined);
    }
  });

  test.each(files)("MF2. %s는 검사를 지나고 id가 파일 이름과 같다", (name) => {
    const result = validateMission(read(`${missionsDir}${name}`));
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(result.ok ? `${result.mission.id}.json` : null).toBe(name);
  });

  test.each(files)("MF3. %s의 목표 표현 · 진입 대사가 그 에피소드 콘텐츠에 있다", (name) => {
    const mission = parseMission(read(`${missionsDir}${name}`));
    const episode = read(`${episodesDir}${mission.episodeId}.json`) as Episode;
    expect(episode.unit_id).toBe(mission.episodeId);
    const expressions = new Map(
      [...(episode.patterns ?? []), ...(episode.words ?? [])].map((entry) => [entry.id, entry]),
    );
    for (const target of mission.targetExpressions) {
      const entry = expressions.get(target.id);
      expect(entry, target.id).toBeDefined();
      expect(target.ko).toBe(entry?.ko);
      expect(target.meaning).toBe(entry?.gloss_en);
    }
    // 진입 대사는 본편의 상대역 대사 그대로다(위키 03).
    expect(
      episode.dialogue.some(
        (line) =>
          line.role === "counterpart" &&
          line.text.ko === mission.opening.ko &&
          line.text.roman === mission.opening.roman &&
          line.text.en === mission.opening.en,
      ),
    ).toBe(true);
  });

  test.each(files)(
    "MF4. %s — 캐스트의 바탕 네 칸은 캐스트 마이그레이션의 그 인물 카드 값 그대로다",
    (name) => {
      const { counterpart } = parseMission(read(`${missionsDir}${name}`));
      if (counterpart.characterId === undefined) return;
      const card = castSql.slice(castSql.indexOf(`('${counterpart.characterId}', 'backpack@`));
      const block = card.slice(0, card.indexOf("), true,"));
      expect(block.length, counterpart.characterId).toBeGreaterThan(0);
      for (const [key, value] of Object.entries(counterpart.base ?? {})) {
        expect(block, key).toContain(`'${key}', '${value}'`);
      }
    },
  );

  test("MF5. 장면 그림(sceneArt) — 1화 pre-5 · 6화 pre-5-v2, 확대 1.1 · 위 맞춤(옛 앱 표 값 그대로)", () => {
    const sceneOf = (name: string) => parseMission(read(`${missionsDir}${name}`)).sceneArt;
    expect(sceneOf("u01-water.json")).toEqual({
      path: "content/images/u01-water/pre-5.webp",
      zoom: 1.1,
      shiftY: 0,
    });
    expect(sceneOf("u06-cafe.json")).toEqual({
      path: "content/images/u06-cafe/pre-5-v2.webp",
      zoom: 1.1,
      shiftY: 0,
    });
  });

  test.each(files)("MF6. %s의 장면 그림은 그 에피소드 콘텐츠의 image_url 가운데 하나다", (name) => {
    const mission = parseMission(read(`${missionsDir}${name}`));
    const imageUrls = new Set<unknown>();
    const collect = (node: unknown): void => {
      if (Array.isArray(node)) node.forEach(collect);
      else if (typeof node === "object" && node !== null)
        for (const [key, value] of Object.entries(node)) {
          if (key === "image_url") imageUrls.add(value);
          collect(value);
        }
    };
    collect(read(`${episodesDir}${mission.episodeId}.json`));
    const path = mission.sceneArt?.path;
    expect(path === undefined || imageUrls.has(path), path).toBe(true);
  });

  // 「먼저 말하지 않기」(withhold)는 서버(JS)와 실험실(Python)이 같은 글을 정규식으로 쓴다. 학습자가 꺼낼 목표의 withhold에 예시 대사 ·
  // 진입 대사가 걸리면 상대역이 예시를 따라 그 정보를 먼저 말해 버린다(문장이 빠진다). 상대역이 꺼내는 목표(u04 way · u09 platform)의
  // withhold는 그 목표 뒤에 할 답(길 안내)이라 예시에 있어도 된다 — 목표 전에 말하면 서버가 뺀다.
  // 알려진 예외: u06의 예시 「오천 원이에요.」(price) — 1판 두 미션은 이번(2026-12-01 미션 여덟 추가)에 고치지 않았다(사용자 결정 대기).
  const knownHits = new Set(["u06-cafe:오천 원이에요."]);
  test.each(files)(
    "MF7. %s — 장면 그림이 있고, withhold는 정규식이며 학습자가 꺼낼 목표의 것은 예시 대사 · 진입 대사에 걸리지 않는다",
    (name) => {
      const mission = parseMission(read(`${missionsDir}${name}`));
      expect(mission.sceneArt, name).toBeDefined();
      const lines = [mission.opening.ko, ...mission.counterpart.samples].filter(
        (line) => !knownHits.has(`${mission.id}:${line}`),
      );
      for (const goal of mission.goals) {
        for (const source of goal.withhold ?? []) {
          const pattern = new RegExp(source);
          if (goal.opener !== "learner") continue;
          expect(
            lines.filter((line) => pattern.test(line)),
            `${goal.id}: ${source}`,
          ).toEqual([]);
        }
      }
    },
  );
});
