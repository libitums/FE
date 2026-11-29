import { describe, expect, test } from "vitest";

import { AUTO_IDEAS_TAP_GUARD_MS, ideaTapAllowed } from "./idea-tap-guard";

// `unit` 계층(IG-U1 ~ U3, QA I2-7): 저절로 열린 보기 판은 바로 앞 탭을 보내기로 받지 않는다.
// 학습 키보드로 보낸 뒤 키보드가 열린 채 답이 오면 판이 같은 자리 · 같은 높이로 키보드를 바꿔 끼워, 다음 글자를 치던 손가락이
// 보기를 눌러 확인 없이 보냈다.

describe("ideaTapAllowed", () => {
  test("IG-U1. 직접 연 판(guard 거짓)은 곧바로 눌러도 보낸다", () => {
    expect(ideaTapAllowed({ guard: false, shownAt: 1_000, now: 1_000 })).toBe(true);
    expect(ideaTapAllowed({ guard: false, shownAt: null, now: 1_000 })).toBe(true);
  });

  test("IG-U2. 저절로 연 판은 선 뒤 AUTO_IDEAS_TAP_GUARD_MS 동안 탭을 받지 않고, 그 뒤에는 받는다", () => {
    expect(AUTO_IDEAS_TAP_GUARD_MS).toBe(700);
    expect(ideaTapAllowed({ guard: true, shownAt: 1_000, now: 1_000 })).toBe(false);
    expect(ideaTapAllowed({ guard: true, shownAt: 1_000, now: 1_699 })).toBe(false);
    expect(ideaTapAllowed({ guard: true, shownAt: 1_000, now: 1_700 })).toBe(true);
  });

  test("IG-U3. 저절로 연 판이 선 시각을 아직 모르면(첫 효과 전) 받지 않는다", () => {
    expect(ideaTapAllowed({ guard: true, shownAt: null, now: 5_000 })).toBe(false);
  });
});
