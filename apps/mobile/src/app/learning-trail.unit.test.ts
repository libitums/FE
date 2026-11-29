import { describe, expect, test } from "vitest";

import { emptyWordbook, isStarredIn, wordbookKeyOf, type Wordbook } from "../lib/wordbook";
import { createLearningTrail } from "./learning-trail";

// `unit` 계층: 레슨 자취 — 단어장 기록과 Letters 추천 신호(ADR-0169).

function trailWith(initial: Wordbook = emptyWordbook) {
  let book = initial;
  const trail = createLearningTrail({
    today: () => "2026-11-20",
    updateWordbook: (update) => {
      book = update(book);
    },
    readWordbook: () => book,
  });
  return { trail, book: () => book };
}

const syllable = (itemId: string, contentRef?: string) => ({
  itemId,
  itemType: "SYLLABLE_BUILD",
  ...(contentRef === undefined ? {} : { contentRef }),
});

describe("단어장", () => {
  test("LT1. 단어 카드 활동이 끝나면 voca ref를 단어장에 적는다", () => {
    const { trail, book } = trailWith();
    trail.cardsSeen("u01", ["voca:a1", undefined, "expr:x"]);
    expect(Object.keys(book().words)).toEqual([wordbookKeyOf("u01", "voca:a1")]);
  });

  test("LT2. 채점 문항의 답은 그 ref 단어에 맞힘 · 틀림으로(건너뜀은 무시)", () => {
    const { trail, book } = trailWith();
    trail.cardsSeen("u01", ["voca:a1"]);
    trail.itemAnswered("u01", syllable("i1", "voca:a1"), "correct");
    trail.itemAnswered("u01", syllable("i2", "voca:a1"), "skipped");
    expect(book().words[wordbookKeyOf("u01", "voca:a1")]?.correct).toBe(1);
  });

  test("LT7. 카드 없이 문항에서 처음 만난 voca 낱말도 그날 적고 첫 판정을 싣는다(ADR-0214 B)", () => {
    const { trail, book } = trailWith();
    trail.itemAnswered("u01", syllable("i1", "voca:z9"), "incorrect");
    expect(book().words[wordbookKeyOf("u01", "voca:z9")]).toMatchObject({
      firstSeen: "2026-11-20",
      correct: 0,
      incorrect: 1,
      last: "incorrect",
    });
  });

  test("LT8. 건너뛴 문항의 낱말도 만난 것으로 적되 답은 싣지 않는다 · voca가 아니면 적지 않는다", () => {
    const { trail, book } = trailWith();
    trail.itemAnswered("u01", syllable("i1", "voca:z9"), "skipped");
    trail.itemAnswered("u01", syllable("i2", "patt:p1"), "correct");
    expect(Object.keys(book().words)).toEqual([wordbookKeyOf("u01", "voca:z9")]);
    expect(book().words[wordbookKeyOf("u01", "voca:z9")]).toMatchObject({ correct: 0, last: null });
  });
});

describe("별(즐겨찾기)", () => {
  test("LT-S1. 카드마다 별 상태 — 단어장에 둘 수 없는 카드(ref 없음 · voca 아님)는 null", () => {
    const { trail } = trailWith();
    trail.cardsSeen("u01", ["voca:a1"]);
    trail.setStar("u01", "voca:a1", true);
    expect(trail.starsOf("u01", ["voca:a1", "voca:b2", undefined, "expr:x"])).toEqual([
      true,
      false,
      null,
      null,
    ]);
  });

  test("LT-S2. 단어장에 없는 단어에 별을 달면 오늘 날짜로 함께 적고, 떼면 기록은 남는다", () => {
    const { trail, book } = trailWith();
    trail.setStar("u01", "voca:b2", true);
    expect(book().words[wordbookKeyOf("u01", "voca:b2")]).toMatchObject({
      firstSeen: "2026-11-20",
      starred: true,
    });
    trail.setStar("u01", "voca:b2", false);
    expect(isStarredIn(book(), "u01", "voca:b2")).toBe(false);
    expect(Object.keys(book().words)).toHaveLength(1);
  });
});

describe("어려움 신호", () => {
  test("LT3. 레슨이 끝나기 전에는 꺼낼 신호가 없다", () => {
    const { trail } = trailWith();
    trail.itemAnswered("u01", syllable("i1"), "incorrect");
    expect(trail.takeSignal()).toBeNull();
  });

  test("LT4. 한글 읽기 문항 틀림만 센다 · 끝나면 신호 한 번 · 꺼내면 비움", () => {
    const { trail } = trailWith();
    trail.itemAnswered("u01", syllable("i1"), "incorrect");
    trail.itemAnswered("u01", { itemId: "i2", itemType: "IMG_MATCH" }, "incorrect");
    trail.itemAnswered("u01", { itemId: "i3", itemType: "CLOZE" }, "incorrect");
    trail.lessonEnded("finished");
    expect(trail.takeSignal()).toEqual({ hangulWrong: 2, repeatWrong: 1, end: "finished" });
    expect(trail.takeSignal()).toBeNull();
  });

  test("LT5. 다시 풀기에서 한글 읽기 문항을 또 틀리면 연속 2", () => {
    const { trail } = trailWith();
    trail.itemAnswered("u01", syllable("i1"), "incorrect");
    trail.repeatWrong("SYLLABLE_BUILD");
    trail.repeatWrong("IMG_MATCH");
    trail.lessonEnded("finished");
    expect(trail.takeSignal()?.repeatWrong).toBe(2);
  });

  test("LT6. 다음 레슨은 새로 센다", () => {
    const { trail } = trailWith();
    trail.itemAnswered("u01", syllable("i1"), "incorrect");
    trail.lessonEnded("exited");
    trail.itemAnswered("u01", syllable("i2"), "correct");
    trail.lessonEnded("finished");
    expect(trail.takeSignal()).toEqual({ hangulWrong: 0, repeatWrong: 0, end: "finished" });
  });
});
