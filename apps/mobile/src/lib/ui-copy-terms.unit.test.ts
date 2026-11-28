import { describe, expect, test } from "vitest";

import { entryLanguageLabel } from "./entry-language";
import { uiCopyFor } from "./ui-copy";
import type { UiLanguage } from "./ui-copy.contract";

// `unit` 계층(QA2-A): 번역 문구의 용어 · 오역 · 문자 섞임. 문구 함수는 표본 인자 쌍으로 불러 분기 안의 글까지 봅니다
// (메신저 사진 안내처럼 첫 인자가 까닭 문자열인 함수 포함).

const NAME = "NAME_X";
const CANDIDATES: readonly unknown[] = [
  NAME,
  1,
  2,
  true,
  false,
  null,
  "photo",
  "voice",
  "sample-gift",
  "no-coins",
  "blocked",
  "failed",
  // 객체를 받는 함수(가입 보상 무제한 끝 시각 `WelcomeGiftEnd` 등)도 글을 내도록.
  { day: "today", hours: 12, minutes: 0 },
];

type Leaf = { readonly path: string; readonly value: string };

function leavesOf(node: unknown, path = ""): Leaf[] {
  if (typeof node === "string") return [{ path, value: node }];
  if (typeof node === "function") {
    const out = new Map<string, Leaf>();
    for (const first of CANDIDATES)
      for (const second of CANDIDATES) {
        try {
          const value = (node as (...args: unknown[]) => unknown)(first, second, NAME, null);
          if (typeof value === "string") out.set(value, { path, value });
        } catch {
          // 인자 모양이 맞지 않는 표본은 건너뜁니다.
        }
      }
    return [...out.values()];
  }
  if (Array.isArray(node)) return node.flatMap((child, i) => leavesOf(child, `${path}[${i}]`));
  if (node !== null && typeof node === "object")
    return Object.entries(node as Record<string, unknown>).flatMap(([key, child]) =>
      leavesOf(child, path === "" ? key : `${path}.${key}`),
    );
  return [];
}

const TRANSLATED: readonly UiLanguage[] = ["es", "id", "ja", "my", "th", "vi", "zh-TW"];

// 엽전의 이름을 소개 · 표제로 부르는 자리 — 여기만 「Yeopjeon」 고유명을 둡니다. 나머지 수 · 단위는 그 언어의 「코인」 번역어입니다.
const YEOPJEON_NAME_PATHS = new Set([
  "coinShop.title",
  "plans.shop.tabs.coins",
  "messengerChat.launch.coinsTitle",
  "messengerChat.launch.coinsBody",
]);

describe.each(TRANSLATED)("QA2-A 용어 · %s", (language) => {
  const leaves = leavesOf(uiCopyFor(language));

  test("I1-4. 「Snapshot」 영어 이름이 섞이지 않는다 — 단추 번역어로 부른다", () => {
    expect(leaves.filter((leaf) => /Snapshot/.test(leaf.value))).toEqual([]);
  });

  test("I1-3. 「Yeopjeon」은 이름 자리에만 — 수 · 단위는 그 언어의 코인 번역어", () => {
    const stray = leaves.filter(
      (leaf) => leaf.value.includes("Yeopjeon") && !YEOPJEON_NAME_PATHS.has(leaf.path),
    );
    expect(stray.map((leaf) => `${leaf.path}: ${leaf.value}`)).toEqual([]);
  });
});

test("F8-3. zh-TW 무료 사용자 구매 단추가 「繼續使用」(계속 사용)으로 읽히지 않는다", () => {
  const copy = uiCopyFor("zh-TW");
  for (const text of [
    copy.plans.continueWith("Premium"),
    copy.plans.shop.cta.continueWith("Premium"),
  ]) {
    expect(text).not.toContain("繼續使用");
    expect(text).toContain("Premium");
  }
});

test("F1-4. 언어 목록의 영어 이름은 「English」다(디자인 자리 글 「Intermediate English」가 아니다)", () => {
  expect(entryLanguageLabel("en")).toBe("English");
});

test("F4-1. 더보기 메뉴의 설정 부제는 설정에 없는 「소리」를 말하지 않는다", () => {
  const expected: Record<UiLanguage, string> = {
    en: "Account, language",
    es: "Cuenta, idioma",
    id: "Akun, bahasa",
    ja: "アカウント・言語",
    my: "အကောင့်၊ ဘာသာစကား",
    th: "บัญชี ภาษา",
    vi: "Tài khoản, ngôn ngữ",
    "zh-TW": "帳號、語言",
  };
  for (const [language, text] of Object.entries(expected))
    expect(uiCopyFor(language as UiLanguage).more.menu.settingsDescription, language).toBe(text);
});

// 문자 섞임 전수 검사 — 각 언어 표에 그 언어가 쓰지 않는 문자 체계가 없다. 라틴은 상품 · 고유명(Premium · Google · Wi-Fi …)으로 모두 허용합니다.
const SCRIPT: Record<string, RegExp> = {
  Hangul: /\p{Script=Hangul}/u,
  Han: /\p{Script=Han}/u,
  Kana: /[\p{Script=Hiragana}\p{Script=Katakana}]/u,
  Thai: /\p{Script=Thai}/u,
  Myanmar: /\p{Script=Myanmar}/u,
};
const ALLOWED: Record<UiLanguage, readonly string[]> = {
  en: [],
  es: [],
  id: [],
  vi: [],
  ja: ["Han", "Kana"],
  th: ["Thai"],
  my: ["Myanmar"],
  "zh-TW": ["Han"],
};
const KNOWN_LETTER = /[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;

test.each(Object.keys(ALLOWED) as UiLanguage[])("QA2-A 문자 섞임 · %s", (language) => {
  const allowed = ALLOWED[language];
  const problems: string[] = [];
  for (const { path, value } of leavesOf(uiCopyFor(language))) {
    for (const [name, pattern] of Object.entries(SCRIPT))
      if (!allowed.includes(name) && pattern.test(value))
        problems.push(`${name} ${path}: ${value}`);
    const unknown = [...value].filter(
      (ch) =>
        /\p{L}/u.test(ch) &&
        !KNOWN_LETTER.test(ch) &&
        !Object.values(SCRIPT).some((pattern) => pattern.test(ch)),
    );
    if (unknown.length > 0) problems.push(`other ${path}: ${unknown.join("")}`);
  }
  expect(problems).toEqual([]);
});
