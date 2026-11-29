import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { expect, test } from "vitest";

// `unit` 계층: 한국어 낱말이 어절 중간에서 줄을 바꾸지 않게 하는 CSS(QA F2-6 · I2-8 — 「안녕하세/요」). Lynx는 `word-break:
// keep-all`을 받습니다(@lynx-js/types csstype · 문화 카드에서 기기 확인, ADR-0066). 값의 효과는 기기에서만 보이므로 선언만 봅니다.

const bodyOf = (path: string, selector: string): string => {
  const css = readFileSync(resolve(process.cwd(), path), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((match) =>
      (match[1] ?? "")
        .split(",")
        .map((part) => part.trim().replace(/\s+/g, " "))
        .includes(selector),
    )
    .map((match) => (match[2] ?? "").replace(/\s+/g, " "))
    .join(" ");
};

const keepAll = /word-break:\s*keep-all/;

test("KLB-C1. 단어장의 한국어 글(줄 · 자세히 · 복습 · 이야기 예문)은 어절 단위로 접힌다", () => {
  for (const [path, selector] of [
    ["src/screens/wordbook/wordbook-screen.css", ".wordbook-row-ko"],
    ["src/screens/wordbook/wordbook-word.css", ".wordbook-word-ko"],
    ["src/screens/wordbook/wordbook-word.css", ".wordbook-review-ko"],
    ["src/screens/wordbook/wordbook-word.css", ".wordbook-word-story-ko"],
  ] as const) {
    expect({ selector, body: bodyOf(path, selector) }).toMatchObject({
      selector,
      body: expect.stringMatching(keepAll),
    });
  }
});

test("KLB-C2. 단어장 줄은 한국어와 로마자가 한 줄에 안 들어가면 로마자를 아래로 내린다(한국어를 줄이지 않음)", () => {
  expect(bodyOf("src/screens/wordbook/wordbook-screen.css", ".wordbook-row-top")).toMatch(
    /flex-wrap:\s*wrap/,
  );
});

test("KLB-C3. 한국어 보기(그림 문항 등)의 글은 어절 단위로 접힌다 — 한국어 보기일 때만 붙는 클래스 아래", () => {
  expect(
    bodyOf(
      "src/components/question-options.css",
      ".question-options-keep-words .ui-lynx-option-selector-label",
    ),
  ).toMatch(keepAll);
});
