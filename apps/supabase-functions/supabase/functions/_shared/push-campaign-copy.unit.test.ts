// 문구 검토(ADR-0208 개정 ⟨2026-11-29 문구 검토 · 에피소드 중간 풀⟩) — 에피소드 중간 7일 풀 · 일곱 언어 자리표시 · 잠금화면 길이 · 앱 용어.

import { describe, expect, test } from "vitest";

import { allCampaignCopy, pushCampaignConfig } from "./push-campaign-config.ts";
import {
  type CampaignLearner,
  type CatalogEpisode,
  type Copy,
  planCampaign,
  renderCopy,
} from "./push-campaign-plan.ts";

const HOUR = 3600_000;
// 2026-11-16 04:05 UTC = 마닐라 12:05(점심), 12:05 UTC = 마닐라 20:05(저녁).
const NOON = Date.UTC(2026, 10, 16, 4, 5);
const EVENING = Date.UTC(2026, 10, 16, 12, 5);
/** 운영 카탈로그(level-5)에서 가장 긴 영어 에피소드 이름 — 「Finding the Restaurant」 · 「Returning the Umbrella」. */
const LONGEST_EPISODE = "Returning the Umbrella";

const catalog: CatalogEpisode[] = [
  { id: "u00-tutorial", steps: ["S1", "S2", "S3", "RP"], title: "Tutorial", character: "승무원" },
  {
    id: "u16-umbrella-return",
    steps: ["S1", "S2", "S3", "S4", "INT", "S5", "S6", "S7", "S8", "CULT", "RP"],
    title: LONGEST_EPISODE,
    character: "서재민",
  },
];
const learner = (n: number, over: Partial<CampaignLearner>): CampaignLearner => ({
  userId: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  lastActiveMs: NOON - 13 * HOUR,
  name: "ana maria",
  country: "PH",
  catalogProgress: null,
  lastCampaignMs: null,
  ...over,
});

/** 잠금화면 폭 — 한중일 글자 · 한글 · 이모지는 두 칸, 나머지는 한 칸(이모지 변형 선택자는 0칸). */
function widthOf(text: string): number {
  let width = 0;
  for (const char of text.replace(/️/gu, ""))
    width +=
      /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/u.test(char) || /\p{Extended_Pictographic}/u.test(char)
        ? 2
        : 1;
  return width;
}
const vars = { name: "Alex", episode: LONGEST_EPISODE, character: "", steps: 2 };
const marks = (text: string) => (text.match(/\{[a-z]+\}/g) ?? []).sort();
const titleOf = (copy: Copy) => copy.en!.title;

/** 그대로 둔 에피소드 중간 문구 네 개(성과가 있던 문구) — 풀 맨 앞 자리(0 · 1번)도 그대로라 `story_step` 기록이 이어집니다. */
const KEPT = {
  noon: ["You left in the middle of {episode} 😢", "Steps left in {episode}: {steps} 🥺"],
  evening: ["The story stopped when you left 🥺", "Your Korean words are fading 😢"],
};

describe("PCC1 에피소드 중간 7일 풀", () => {
  test("기존 네 문구는 0 · 1번 그대로, 새 문구 13개(점심 9 · 저녁 8)", () => {
    const mid = pushCampaignConfig.copy.mid!;
    expect(mid.noon.slice(0, 2).map(titleOf)).toEqual(KEPT.noon);
    expect(mid.evening.slice(0, 2).map(titleOf)).toEqual(KEPT.evening);
    expect(mid.noon).toHaveLength(9);
    expect(mid.evening).toHaveLength(8);
    const titles = [...mid.noon, ...mid.evening].map(titleOf);
    expect(new Set(titles).size).toBe(titles.length);
  });

  test("쉰 지 7일 동안 같은 사람에게 같은 문구가 다시 오지 않고, 모두 에피소드 중간 풀의 문구다", () => {
    const progress = {
      "u00-tutorial": ["intro", "S1", "S2", "S3", "RP"],
      "u16-umbrella-return": ["S1"],
    };
    const mid = pushCampaignConfig.copy.mid!;
    // S1만 끝냄 → 남은 단계 10.
    const own = new Set(
      [...mid.noon, ...mid.evening].map((copy) =>
        renderCopy(titleOf(copy), { ...vars, steps: 10 }),
      ),
    );
    const sent = new Map<string, string[]>();
    for (let day = 0; day < 7; day += 1)
      for (const at of [NOON, EVENING]) {
        const learners = Array.from({ length: 40 }, (_, n) =>
          learner(n, { catalogProgress: progress }),
        );
        const { rows } = planCampaign({
          learners,
          catalog,
          config: pushCampaignConfig,
          nowMs: at + day * 24 * HOUR,
        });
        expect(rows, `${day}`).toHaveLength(40);
        for (const row of rows) {
          expect(row.segment).toBe("episode-mid");
          expect(row.series).toBe("빈도 · mid");
          if (row.storyStep !== "daily:last") expect(own.has(row.title), row.title).toBe(true);
          sent.set(row.userId, [...(sent.get(row.userId) ?? []), row.title]);
        }
      }
    for (const [user, titles] of sent)
      expect(new Set(titles).size, `${user} ${titles.join(" | ")}`).toBe(14);
  });

  test("새 문구 — 일곱 언어 자리표시가 영어와 같고 {name} · {episode} · {steps}만, 영어 제목 ≤ 40 · 본문 ≤ 90(가장 긴 에피소드 이름), 이모지는 제목 끝 하나, 겁주기 꼴 없음", () => {
    const mid = pushCampaignConfig.copy.mid!;
    const fresh = [...mid.noon.slice(2), ...mid.evening.slice(2)];
    expect(fresh).toHaveLength(13);
    for (const copy of fresh) {
      const en = copy.en!;
      expect([...renderCopy(en.title, vars)].length, en.title).toBeLessThanOrEqual(40);
      expect([...renderCopy(en.body, vars)].length, en.body).toBeLessThanOrEqual(90);
      expect(`${en.title} ${en.body}`, en.title).not.toMatch(
        /fading|forget|lose|losing|disappear/iu,
      );
      for (const [lang, entry] of Object.entries(copy)) {
        expect(entry.body, `${en.title} ${lang}`).toContain("{name}");
        expect(marks(entry.title), `${en.title} ${lang}`).toEqual(marks(en.title));
        expect(marks(entry.body), `${en.title} ${lang}`).toEqual(marks(en.body));
        for (const mark of [...marks(entry.title), ...marks(entry.body)])
          expect(["{name}", "{episode}", "{steps}"], `${en.title} ${lang}`).toContain(mark);
        const emoji = [...entry.title.matchAll(/\p{Extended_Pictographic}/gu)];
        expect(emoji, `${entry.title}`).toHaveLength(1);
        expect(entry.title, lang).toMatch(/\p{Extended_Pictographic}️?$/u);
        expect(entry.body, `${entry.body}`).not.toMatch(/\p{Extended_Pictographic}/u);
      }
    }
  });
});

describe("PCC2 잠금화면 길이 · 용어 — 튜토리얼 · 복귀 대안 · 마지막 · 새 에피소드 중간", () => {
  const checked = allCampaignCopy(pushCampaignConfig).filter(
    ([id]) =>
      id === "last" ||
      id.startsWith("tutorial-") ||
      /^mid:noon:[2-8]$/.test(id) ||
      /^mid:evening:[2-7]$/.test(id),
  );

  test("일곱 언어 모두 제목 폭 ≤ 42 · 본문 폭 ≤ 100(영어 40 · 90과 비슷한 화면 폭, 한중일 · 이모지 두 칸)", () => {
    expect(checked).toHaveLength(1 + 4 * 13 + 2 * 4 + 13);
    const over: string[] = [];
    for (const [id, copy] of checked)
      for (const [lang, entry] of Object.entries(copy)) {
        const title = widthOf(renderCopy(entry.title, vars));
        const body = widthOf(renderCopy(entry.body, vars));
        if (title > 42) over.push(`${id} ${lang} title ${title}: ${entry.title}`);
        if (body > 100) over.push(`${id} ${lang} body ${body}: ${entry.body}`);
      }
    expect(over).toEqual([]);
  });

  test("승무원 복귀 제목은 40자 안(뜻 유지)", () => {
    const winback = pushCampaignConfig.copy["tutorial-lesson1"]!.winback[1]!;
    expect(winback.en!.title).toBe("The flight attendant is still asking 🛫");
    expect([...winback.en!.title].length).toBeLessThanOrEqual(40);
  });

  test("앱과 같은 용어 — 에피소드 이름표(Tập · Episodio · エピソード · 第…集 · Episod), 문장 만들기 조각(mảnh · potongan · piezas · ピース · 詞塊)", () => {
    const text = (lang: string) =>
      checked.map(([, copy]) => `${copy[lang]!.title} ${copy[lang]!.body}`).join("\n");
    expect(text("vi")).not.toMatch(/Episode \d/u);
    expect(text("vi")).toMatch(/Tập 1/u);
    expect(text("es")).toMatch(/Episodio 1/u);
    expect(text("es")).not.toMatch(/Episode \d/u);
    expect(text("ja")).toMatch(/エピソード1/u);
    expect(text("zh-TW")).toMatch(/第 ?1 ?集/u);
    expect(text("ms")).toMatch(/Episod 1/u);
    expect(text("id")).not.toMatch(/ubin kata|titik-titik/u);
    expect(text("ms")).not.toMatch(/jubin|\bcuma\b/u);
    expect(text("vi")).not.toMatch(/thẻ từ/u);
    expect(text("zh-TW")).not.toMatch(/字卡/u);
  });
});
