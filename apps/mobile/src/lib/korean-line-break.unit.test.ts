import { describe, expect, test } from "vitest";

import { keepsKoreanWords } from "./korean-line-break";

// `unit` 계층: 어절 단위 줄바꿈(`word-break: keep-all`)을 걸어도 되는 글인지 가립니다(QA F2-6 · I2-8 — 「안녕하세/요」).
// keep-all은 한국어 어절을 지키지만, 띄어쓰기 없는 문자(한자 · 가나 · 태국어 · 미얀마어 등)에서는 끊을 자리를 없애므로 그런 글에는 걸지
// 않습니다.

describe("keepsKoreanWords", () => {
  test("KLB1. 한글이 든 글은 참 — 라틴 · 숫자 · 문장부호 · 공백이 섞여도", () => {
    expect(keepsKoreanWords(["안녕하세요"])).toBe(true);
    expect(keepsKoreanWords(["물 주세요.", "KTX 표 2장", "네, 괜찮아요!"])).toBe(true);
  });

  test("KLB1b. 한국어 보기에 라틴 보기가 섞여도 참 — 라틴은 keep-all이어도 띄어쓰기에서 접힌다(리뷰)", () => {
    expect(keepsKoreanWords(["안녕하세요", "Hello"])).toBe(true);
  });

  test("KLB2. 한글이 하나도 없거나 띄어쓰기 없는 문자가 섞이면 거짓", () => {
    expect(keepsKoreanWords(["Hello", "Thanks"])).toBe(false);
    expect(keepsKoreanWords(["現金"])).toBe(false);
    expect(keepsKoreanWords(["お金", "안녕"])).toBe(false);
    expect(keepsKoreanWords(["เงินสด"])).toBe(false);
    expect(keepsKoreanWords(["ငွေသား"])).toBe(false);
    expect(keepsKoreanWords(["안녕 現金"])).toBe(false);
  });

  test("KLB3. 빈 목록은 거짓", () => {
    expect(keepsKoreanWords([])).toBe(false);
  });
});
