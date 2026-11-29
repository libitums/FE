import { expect, test } from "vitest";

import { signupRewardCopy } from "../../lib/ui-copy-signup-reward";

// `unit` 계층(SR-U9, ADR-0174 개정 2026-11-29): 가입 권유 카드 · 가입 보상 창 문구는 걷어냈다. 남은 보상 모달 문구(푸시 보상 ·
// 첫날 무제한 시작 안내가 씀)는 여덟 언어 모두 제 말이다.

test("SR-U9 카드 · 가입 창 문구가 없고, 남은 문구는 영어를 그대로 쓰는 칸이 없다", () => {
  const { en, ...others } = signupRewardCopy;
  for (const key of ["cardTitle", "cardBody", "signUp", "title", "bodyGuest", "coinsLine"]) {
    expect(en, key).not.toHaveProperty(key);
  }
  for (const [language, copy] of Object.entries(others)) {
    for (const key of ["tag", "bodyNew", "gotIt", "pushTitle"] as const) {
      expect(copy[key], `${language}.${key}`).not.toBe(en[key]);
      expect(copy[key].trim(), `${language}.${key}`).not.toBe("");
    }
    expect(copy.amountSpoken(100), language).toContain("100");
    expect(copy.hoursShort(1), language).toContain("1");
  }
  expect(en.hoursShort(1)).toBe("1h");
});
