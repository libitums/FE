import { describe, expect, test } from "vitest";

import {
  flightCoinCount,
  signupRewardHoldsLaunch,
  signupRewardRecordAfter,
  signupRewardRecordFrom,
  signupRewardStorageKey,
} from "./signup-reward-record";

// `unit` 계층(SR-U3 ~ U7): 가입 보상의 판정 · 기기 기록(ADR-0174). 개정 2026-11-29 — 카드 · 모달이 없고, 받은 엽전은 지갑 칩에만.

test("SR-U3 기록 읽기 — 계정마다 키, 모양이 틀리면 null", () => {
  expect(signupRewardStorageKey("user-1")).toBe("libitum.signup-reward.user-1");
  expect(signupRewardRecordFrom(JSON.stringify({ amount: 100, shown: false }))).toEqual({
    amount: 100,
    shown: false,
  });
  expect(signupRewardRecordFrom(JSON.stringify({ amount: 0, shown: true }))).toEqual({
    amount: 0,
    shown: true,
  });
  expect(signupRewardRecordFrom(null)).toBeNull();
  expect(signupRewardRecordFrom("")).toBeNull();
  expect(signupRewardRecordFrom("{")).toBeNull();
  expect(signupRewardRecordFrom(JSON.stringify({ amount: "100", shown: false }))).toBeNull();
  expect(signupRewardRecordFrom(JSON.stringify({ amount: -5, shown: false }))).toBeNull();
  // shown이 참이 아니면 안 본 것으로 읽는다.
  expect(signupRewardRecordFrom(JSON.stringify({ amount: 100 }))).toEqual({
    amount: 100,
    shown: false,
  });
});

test("SR-U4 지급 뒤 기록 — 받았든 아니든 이 기기에서 끝난 것으로(모달 없음 — 개정 2026-11-29)", () => {
  expect(signupRewardRecordAfter({ granted: 100, balance: 100 })).toEqual({
    amount: 100,
    shown: true,
  });
  expect(signupRewardRecordAfter({ granted: 0, balance: 470 })).toEqual({
    amount: 0,
    shown: true,
  });
});

describe("SR-U6 엽전 출시 지급을 미루나 — 이 계정의 가입 보상 물음이 끝날 때까지만", () => {
  test.each([
    // 로그인했고 이 계정의 지급을 아직 묻지 않았으면 미룬다 — 서버 지갑이 가입 보상을 먼저 반영한다.
    ["signed-in", null, false, true],
    // 물었는데 실패했으면(기록 없음) 막지 않는다 — RPC가 아직 없는 서버에서도 출시 모달이 선다.
    ["signed-in", null, true, false],
    // 기록이 있으면(받음 · 지급 0 · 옛 앱이 남긴 모달 대기) 막지 않는다 — 모달이 없다.
    ["signed-in", { amount: 100, shown: false }, true, false],
    ["signed-in", { amount: 100, shown: true }, true, false],
    ["signed-in", { amount: 0, shown: true }, true, false],
    ["guest", null, false, false],
    ["signed-out", null, false, false],
  ] as const)("%s · %o · 물음 %s → %s", (account, record, attempted, held) => {
    expect(signupRewardHoldsLaunch({ account, record, attempted })).toBe(held);
  });
});

test("SR-U7 날기 동안 칩 — 닿은 몫만큼 오르고 넘치지 않는다", () => {
  expect(flightCoinCount(30, 100, 0, 6)).toBe(30);
  expect(flightCoinCount(30, 100, 3, 6)).toBe(80);
  expect(flightCoinCount(30, 100, 1, 6)).toBe(47);
  expect(flightCoinCount(30, 100, 6, 6)).toBe(130);
  expect(flightCoinCount(30, 100, 9, 6)).toBe(130);
  expect(flightCoinCount(0, 100, 1, 0)).toBe(100);
});
