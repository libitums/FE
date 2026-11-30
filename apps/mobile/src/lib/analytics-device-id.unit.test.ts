import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { analyticsDeviceIdStorageKey, loadOrCreateAnalyticsDeviceId } from "./analytics-device-id";

// 강제 업데이트 화면의 기기 분석 ID(ADR-0086 D6 개정 2026-11-30)입니다 — 실행마다 같아야 합니다.

let store: Map<string, string>;
beforeEach(() => {
  store = new Map();
  vi.stubGlobal("NativeModules", {
    StorageModule: {
      get: (k: string) => store.get(k) ?? null,
      set: (k: string, v: string) => void store.set(k, v),
      remove: (k: string) => void store.delete(k),
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const DEVICE_ID = /^device-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("AD-U1 처음이면 `device-` + UUID v4 모양을 짓고 저장소에 적는다", () => {
  const id = loadOrCreateAnalyticsDeviceId(() => 0.5);

  expect(id).toMatch(DEVICE_ID);
  expect(store.get(analyticsDeviceIdStorageKey)).toBe(id);
});

test("AD-U2 적힌 값이 있으면 그것을 돌려준다 — 다음 실행도 같은 ID", () => {
  const first = loadOrCreateAnalyticsDeviceId(() => 0.1);
  const second = loadOrCreateAnalyticsDeviceId(() => 0.9);

  expect(second).toBe(first);
});

test("AD-U3 모양이 깨진 저장값은 버리고 새로 짓는다", () => {
  store.set(analyticsDeviceIdStorageKey, "not-a-device-id");

  const id = loadOrCreateAnalyticsDeviceId(() => 0.3);

  expect(id).toMatch(DEVICE_ID);
  expect(store.get(analyticsDeviceIdStorageKey)).toBe(id);
});

test("AD-U4 저장소가 없거나 던져도 던지지 않고 이번 실행의 ID를 돌려준다", () => {
  vi.stubGlobal("NativeModules", {
    StorageModule: {
      get: () => {
        throw new Error("boom");
      },
      set: () => {
        throw new Error("boom");
      },
      remove: () => undefined,
    },
  });

  expect(loadOrCreateAnalyticsDeviceId(() => 0.2)).toMatch(DEVICE_ID);
});
