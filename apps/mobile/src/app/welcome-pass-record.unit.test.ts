import { expect, test } from "vitest";

import {
  welcomePassNoticedStorageKey,
  welcomePassShownFrom,
  welcomePassShownStorageKey,
  welcomePassStartedStorageKey,
} from "./welcome-pass-record";

// `unit` 계층(WS-U7, WH-U9 — ADR-0186 개정 4 · 5): 첫날 무제한의 기기 기록(계정마다). 옛 앱의 가입 보상 창 기록(읽기만 — 이행),
// 새 앱의 튜토리얼 끝 시작 기록, 시작 안내를 봤는지.

test("WS-U7 시각 기록 — 양의 정수 ms만 읽고 틀리면 null", () => {
  expect(welcomePassShownFrom("1764200000000")).toBe(1_764_200_000_000);
  expect(welcomePassShownFrom(null)).toBeNull();
  expect(welcomePassShownFrom("")).toBeNull();
  expect(welcomePassShownFrom("abc")).toBeNull();
  expect(welcomePassShownFrom("-5")).toBeNull();
  expect(welcomePassShownFrom("0")).toBeNull();
  expect(welcomePassShownFrom("1.5")).toBeNull();
});

test("WH-U9 키는 계정마다 — 옛 창 기록 키는 그대로, 새 시작 · 안내 키는 따로", () => {
  expect(welcomePassShownStorageKey("user-1")).toBe("libitum.welcome-pass.shown-at.user-1");
  expect(welcomePassStartedStorageKey("user-1")).toBe("libitum.welcome-pass.tutorial-at.user-1");
  expect(welcomePassNoticedStorageKey("user-1")).toBe("libitum.welcome-pass.noticed.user-1");
});
