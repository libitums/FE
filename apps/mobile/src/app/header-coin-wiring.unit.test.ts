import { expect, test } from "vitest";

import { withHeaderCoinCount } from "./header-coin-wiring";

// `unit` 계층(QA F2-2 · I2-4): 화면에 넘기는 보유 엽전은 머리 칩 값이 정본이다.

test("HC1. 머리 칩 값이 있으면 화면 결선의 coinCount를 그 값으로 바꾼다", () => {
  expect(withHeaderCoinCount({ coinCount: 5, other: 1 }, 217)).toEqual({
    coinCount: 217,
    other: 1,
  });
});

test("HC2. 머리 칩 값이 없으면(불러오는 중) 기기 값을 그대로 둔다", () => {
  const wiring = { coinCount: 5 };
  expect(withHeaderCoinCount(wiring, null)).toBe(wiring);
});

test("HC3. 칩 값 0도 정본이다 — 기기 값으로 되돌리지 않는다", () => {
  expect(withHeaderCoinCount({ coinCount: 5 }, 0)).toEqual({ coinCount: 0 });
});
