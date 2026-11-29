import { expect, test } from "vitest";

import {
  LEGACY_WELCOME_PASS_MS,
  WELCOME_PASS_MS,
  WELCOME_START_CAP_MS,
  welcomeNoticeDue,
  welcomePassOf,
  welcomeStartDue,
  welcomeWindowOf,
  type WelcomePassBasis,
} from "./welcome-pass";

// `unit` 계층(WH-U1 ~ U8, ADR-0186 개정 5 — 사용자 결정 2026-11-29): 첫날 무제한은 튜토리얼(u00)을 끝낸 순간부터 1시간이다.
// 계정 생성 뒤 48시간 안에 처음 「회원 · 튜토리얼 끝냄」이 된 때를 이 기기에 적고 그때부터 1시간. 옛 앱이 적은 가입 보상 창 기록
// (`shown-at`, 24시간)이 있으면 그 끝까지 그대로 두고 새로 주지 않는다(이행 규칙 — 「이미 받은 사람은 24시간 끝날 때까지」).

const HOUR = 3_600_000;
const created = 1_000 * HOUR;
const basis = (patch: Partial<WelcomePassBasis> = {}): WelcomePassBasis => ({
  accountCreatedAt: created,
  legacyShownAtMs: null,
  startedAtMs: null,
  ...patch,
});

test("WH-U1 길이는 1시간, 옛 창 기록의 길이는 24시간, 시작 상한은 생성 뒤 48시간", () => {
  expect(WELCOME_PASS_MS).toBe(HOUR);
  expect(LEGACY_WELCOME_PASS_MS).toBe(24 * HOUR);
  expect(WELCOME_START_CAP_MS).toBe(48 * HOUR);
});

test("WH-U2 새 시작 기록이 있으면 그때부터 1시간 — 튜토리얼을 생성 두 시간 뒤에 끝내도", () => {
  const start = created + 2 * HOUR;
  const window = welcomeWindowOf(basis({ startedAtMs: start }));
  expect(window).toEqual({ startedAtMs: start, endsAtMs: start + HOUR });
  expect(welcomePassOf(window, start + 59 * 60_000, "none")).toEqual({
    kind: "timed",
    startedAtMs: start,
    endsAtMs: start + HOUR,
  });
  expect(welcomePassOf(window, start + HOUR, "none")).toBeUndefined();
});

test("WH-U3 이행 — 옛 창 기록(24시간)이 있으면 옛 끝을 그대로 둔다, 새 기록보다 앞선다", () => {
  const shown = created + 3 * HOUR;
  const legacy = { startedAtMs: shown, endsAtMs: shown + 24 * HOUR };
  expect(welcomeWindowOf(basis({ legacyShownAtMs: shown }))).toEqual(legacy);
  expect(welcomeWindowOf(basis({ legacyShownAtMs: shown, startedAtMs: shown + HOUR }))).toEqual(
    legacy,
  );
  // 업데이트 뒤 열 시간이 지나도 옛 끝까지 무제한.
  expect(welcomePassOf(legacy, shown + 10 * HOUR, "none")).toEqual({ kind: "timed", ...legacy });
});

test("WH-U4 이행 — 옛 창 기록이 있으면 튜토리얼을 끝냈어도 새로 시작하지 않는다(옛 창이 이미 끝났어도)", () => {
  const shown = created + 3 * HOUR;
  const legacy = basis({ legacyShownAtMs: shown });
  expect(welcomeStartDue(legacy, true, shown + 30 * HOUR)).toBe(false);
  expect(welcomePassOf(welcomeWindowOf(legacy), shown + 30 * HOUR, "none")).toBeUndefined();
  // 옛 앱이 생성 48시간 뒤에 적은 기록은 옛 규칙대로 계정 생성 기준(이미 끝남).
  const late = created + 50 * HOUR;
  expect(welcomeWindowOf(basis({ legacyShownAtMs: late }))).toEqual({
    startedAtMs: created,
    endsAtMs: created + 24 * HOUR,
  });
});

test("WH-U5 시작 — 회원 · 튜토리얼 끝냄 · 생성 뒤 48시간 안 · 기록 없음일 때만 지금 적는다", () => {
  expect(welcomeStartDue(basis(), true, created + 2 * HOUR)).toBe(true);
  expect(welcomeStartDue(basis(), true, created)).toBe(true);
  expect(welcomeStartDue(basis(), true, created + WELCOME_START_CAP_MS)).toBe(true);
  // 튜토리얼 중 · 상한 지남 · 시계가 생성보다 앞 · 비회원 · 이미 적힘이면 적지 않는다.
  expect(welcomeStartDue(basis(), false, created + HOUR)).toBe(false);
  expect(welcomeStartDue(basis(), true, created + WELCOME_START_CAP_MS + 1)).toBe(false);
  expect(welcomeStartDue(basis(), true, created - 1)).toBe(false);
  expect(welcomeStartDue(basis({ accountCreatedAt: null }), true, created)).toBe(false);
  expect(welcomeStartDue(basis({ startedAtMs: created + HOUR }), true, created + 2 * HOUR)).toBe(
    false,
  );
});

test("WH-U6 기록이 없거나(튜토리얼 전 · 늦은 계정) 믿을 수 없으면 이용권 없음 — 계정 생성 기준으로 돌아가지 않는다", () => {
  expect(welcomeWindowOf(basis())).toBeNull();
  expect(welcomeWindowOf(basis({ accountCreatedAt: null, startedAtMs: created }))).toBeNull();
  // 생성보다 앞(시계 되돌림) · 상한 뒤에 적힌 새 기록은 믿지 않는다.
  expect(welcomeWindowOf(basis({ startedAtMs: created - 1 }))).toBeNull();
  expect(welcomeWindowOf(basis({ startedAtMs: created + WELCOME_START_CAP_MS + 1 }))).toBeNull();
});

test("WH-U7 시작 안내는 새 규칙으로 시작했고 · 아직 안 봤고 · 지금 이용권이 그려질 때만", () => {
  const start = created + 2 * HOUR;
  const pass = { kind: "timed", startedAtMs: start, endsAtMs: start + HOUR } as const;
  expect(welcomeNoticeDue(basis({ startedAtMs: start }), false, pass)).toBe(true);
  expect(welcomeNoticeDue(basis({ startedAtMs: start }), true, pass)).toBe(false);
  // 끝났거나 구독 중 · 모름(이용권 undefined)이면 안내도 없다.
  expect(welcomeNoticeDue(basis({ startedAtMs: start }), false, undefined)).toBe(false);
  // 옛 창 기록으로 이어지는 사람은 이미 옛 창에서 알았다.
  const both = basis({ legacyShownAtMs: start, startedAtMs: start });
  expect(welcomeNoticeDue(both, false, pass)).toBe(false);
  expect(welcomeNoticeDue(basis(), false, pass)).toBe(false);
});

test("WH-U8 구독 중이거나 구독 상태를 모르면 칩 · 모달의 이용권은 없다(개정 2 그대로)", () => {
  const window = { startedAtMs: created, endsAtMs: created + HOUR };
  expect(welcomePassOf(window, created + 1, "active")).toBeUndefined();
  expect(welcomePassOf(window, created + 1, "unknown")).toBeUndefined();
  expect(welcomePassOf(null, created + 1, "none")).toBeUndefined();
});
