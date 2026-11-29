import { expect, test } from "vitest";

import { decodeEpisode, type DecodeResult } from "./index";
import { minimalEpisode } from "./episode-wire.test-support";

// `unit` 계층: 화자 이름 표 `names_en`(QA2-G) — 「한국어 화자 이름 → 영어 이름」. 틀려도 에피소드는 거부하지 않는다.

function decoded(names: unknown): Extract<DecodeResult, { ok: true }> {
  const result = decodeEpisode(minimalEpisode(names === undefined ? {} : { names_en: names }));
  if (!result.ok) throw new Error(`fail: ${JSON.stringify(result.errors)}`);
  return result;
}

const codes = (result: Extract<DecodeResult, { ok: true }>) =>
  result.warnings.map((warning) => warning.code);

test("NM1. 이름 표를 앞뒤 공백을 걷어 옮기고 경고가 없다", () => {
  const result = decoded({ 점원: "Clerk", " 편의점 점원 ": " Convenience store clerk " });
  expect(result.episode.namesEn).toEqual({
    점원: "Clerk",
    "편의점 점원": "Convenience store clerk",
  });
  expect(codes(result)).not.toContain("invalid-translation");
});

test("NM2. 표가 없으면 키가 없다", () => {
  const result = decoded(undefined);
  expect("namesEn" in result.episode).toBe(false);
});

test("NM3. 문자열이 아닌 값 · 빈 이름 · 「나」 화자는 그 항목만 빼고 경고 하나", () => {
  const result = decoded({ 점원: "Clerk", 미나: 3, 사장님: "  ", 플레이어: "Me", "": "x" });
  expect(result.episode.namesEn).toEqual({ 점원: "Clerk" });
  expect(codes(result).filter((code) => code === "invalid-translation")).toHaveLength(1);
});

test("NM4. 표가 객체가 아니면 표 없이 경고 하나, 에피소드는 디코드된다", () => {
  for (const bad of ["Clerk", ["Clerk"], null]) {
    const result = decoded(bad);
    expect("namesEn" in result.episode).toBe(false);
    expect(codes(result).filter((code) => code === "invalid-translation")).toHaveLength(1);
  }
});

test("NM5. 남은 항목이 하나도 없으면 키가 없다", () => {
  const result = decoded({ 미나: 1 });
  expect("namesEn" in result.episode).toBe(false);
});
