import { expect, test } from "vitest";

import type { CatalogEntry } from "../lib/episode-catalog";
import { emptyWordbook, withCardsSeen } from "../lib/wordbook";
import { wordbookEntriesOf } from "./wordbook-entries";

// `unit` 계층: 단어장 예문 소리 id(ADR-0214 D4 「Play example」) — 보이는 예문과 짝인 소리만, 음성 정보 파일에 있을 때만.

const card = (ref: string, example: string, exampleAudioUrl?: string) => ({
  id: `c-${ref}`,
  type: "VOCAB_CARD",
  ref,
  context: { ko: "낱말", roman: "natmal" },
  example: { ko: example, roman: "", en: "" },
  cardKind: "word",
  ...(exampleAudioUrl === undefined ? {} : { exampleAudioUrl }),
});

const word = (id: string, example?: string, exampleAudioUrl?: string) => ({
  id,
  ko: "낱말",
  roman: "natmal",
  glossEn: "word",
  role: "target",
  ...(example === undefined ? {} : { example: { ko: example } }),
  ...(exampleAudioUrl === undefined ? {} : { exampleAudioUrl }),
});

const catalog = [
  {
    status: "ready",
    id: "u03-mina",
    order: 3,
    title: "미나",
    version: "1",
    source: "remote",
    warnings: [],
    episode: {
      title: "미나",
      words: [
        word("voca:card-own", "카드 예문.", "u03-mina/lex-voca-card-own-ex"),
        word("voca:card-same", "같은 예문.", "u03-mina/lex-voca-card-same-ex"),
        word("voca:card-diff", "표 예문.", "u03-mina/lex-voca-card-diff-ex"),
        word("voca:table", "표만 예문.", "u03-mina/lex-voca-table-ex"),
        word("voca:none"),
        word("voca:no-audio", "소리 없는 예문."),
      ],
      units: [
        {
          id: "S1",
          items: [
            card("voca:card-own", "카드 예문.", "u03-mina/s1-01-ex"),
            card("voca:card-same", "같은 예문."),
            card("voca:card-diff", "카드만 예문."),
          ],
        },
      ],
    },
  },
] as unknown as CatalogEntry[];

const day = "2026-11-29";
const refs = [
  "voca:card-own",
  "voca:card-same",
  "voca:card-diff",
  "voca:table",
  "voca:none",
  "voca:no-audio",
];
const book = withCardsSeen(emptyWordbook, "u03-mina", refs, day);

test("EA1. 카드 예문 소리가 이긴다 · 카드에 없으면 같은 글의 낱말 표 소리 · 글이 다르면 없음 · 표만이면 표 소리", () => {
  const entries = wordbookEntriesOf(book, catalog, day, () => true);
  expect(entries.map((e) => e.exampleAudioId)).toEqual([
    "u03-mina/s1-01-ex",
    "u03-mina/lex-voca-card-same-ex",
    null,
    "u03-mina/lex-voca-table-ex",
    null,
    null,
  ]);
});

test("EA2. 음성 정보 파일에 없는 id는 소리 없음 — 확인 수단이 없으면(기본) 모두 없음", () => {
  const known = (id: string) => id === "u03-mina/lex-voca-table-ex";
  expect(wordbookEntriesOf(book, catalog, day, known).map((e) => e.exampleAudioId)).toEqual([
    null,
    null,
    null,
    "u03-mina/lex-voca-table-ex",
    null,
    null,
  ]);
  expect(wordbookEntriesOf(book, catalog, day).every((e) => e.exampleAudioId === null)).toBe(true);
});
