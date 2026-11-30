import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@lynx-js/react/testing-library";

import { APP_POLICY_KEY } from "../lib/app-policy";
import { analyticsDeviceIdStorageKey } from "../lib/analytics-device-id";
import { authSessionStorageKey, serializeAuthSession } from "../lib/auth-session";
import type { EntryEvent } from "../lib/entry-flow";
import { bootContentApp, settle } from "./test-helpers/episode-content-boot";
import type { BootOptions } from "./test-helpers/episode-content-boot";
import { guestMarkerKey, jwtFor } from "./test-helpers/guest-entry";
import { setGlobalProps } from "./test-helpers/journey-map-host";
import { passSplash } from "./test-helpers/pass-splash";

// `integration` 계층: 앱 루트 훅의 정책 받기 → 저장소 → 스플래시가 나가는 순간의 판정 → 진입 화면 교체 →
// 호스트 모듈로 스토어 열기까지 한 트리에서 봅니다(ADR-0086). 대역은 경계뿐 — 가짜 전송(`fetch`) ·
// `StorageModule` · `AppUpdateModule` · 호스트 globalProps · 가짜 시계.

afterEach(() => {
  cleanup();
  setGlobalProps(undefined);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const policy = (minBuild: Record<string, number>) =>
  JSON.stringify({ schema: "app-policy-1", min_build: minBuild });
const android = (build: number) => ({
  appVersion: { platform: "android", name: "0.1.0", build },
});

/** 정책이 저장될 때까지 스플래시를 잡아 두었다가 넘깁니다(실제 기기에서 로고가 끝나기 전에 정책이 옵니다). */
async function boot(options: BootOptions) {
  const booted = await bootContentApp({ ...options, splash: "hold" });
  await passSplash();
  vi.useRealTimers();
  return booted;
}

function hostModule(openStore: (callback: (payload: unknown) => void) => void): void {
  (NativeModules as unknown as Record<string, unknown>)["AppUpdateModule"] = { openStore };
}

// ------------------------------------------------------------------------- IU1

test("[IU1] 최소 빌드보다 낮으면 스플래시 뒤 강제 업데이트 화면이 서고 앱에 들어가지 않는다", async () => {
  const events: EntryEvent[] = [];
  const { store } = await boot({
    content: { "app-policy.json": policy({ android: 7 }) },
    globalProps: android(6),
    onEntryEvent: (event) => events.push(event),
  });

  expect(screen.getByTestId("update-required-screen-title")).toBeInTheDocument();
  expect(screen.queryByTestId("splash-screen-logo")).toBeNull();
  expect(screen.queryAllByTestId(/^ui-lynx-bottom-navigator-item-/)).toHaveLength(0);
  expect(screen.queryByTestId("journey-map-screen")).toBeNull();
  expect(store.get(APP_POLICY_KEY)).toBe(policy({ android: 7 }));
  expect(events).toEqual([
    { name: "app_update_required_shown", platform: "android", build: "6", minBuild: "7" },
  ]);
});

// ------------------------------------------------------------------------- IU2

test("[IU2] 최소 빌드 이상이면 여정 맵으로 들어간다", async () => {
  await boot({ content: { "app-policy.json": policy({ android: 7 }) }, globalProps: android(7) });

  expect(screen.queryByTestId("update-required-screen-title")).toBeNull();
  expect(screen.getByTestId("ui-lynx-bottom-navigator-item-journey")).toBeInTheDocument();
});

// ------------------------------------------------------------------------- IU3

test("[IU3] 정책 파일이 없으면(404) 저장하지 않고 여정 맵으로 들어간다", async () => {
  const { store, urls } = await boot({ content: {}, globalProps: android(1) });

  expect(screen.getByTestId("ui-lynx-bottom-navigator-item-journey")).toBeInTheDocument();
  expect(store.has(APP_POLICY_KEY)).toBe(false);
  expect(urls.some((url) => url.includes("/content/app-policy.json?m="))).toBe(true);
});

// ------------------------------------------------------------------------- IU4

test("[IU4] 오프라인이어도 지난 실행에 저장한 정책으로 막는다", async () => {
  await boot({
    content: {},
    offline: true,
    preStore: { [APP_POLICY_KEY]: policy({ android: 7 }) },
    globalProps: android(6),
  });

  expect(screen.getByTestId("update-required-screen-title")).toBeInTheDocument();
});

// ------------------------------------------------------------------------- IU5

test("[IU5] 다른 플랫폼의 최소 빌드는 보지 않는다", async () => {
  await boot({ content: { "app-policy.json": policy({ ios: 99 }) }, globalProps: android(1) });

  expect(screen.getByTestId("ui-lynx-bottom-navigator-item-journey")).toBeInTheDocument();
});

// ------------------------------------------------------------------------- IU6

test("[IU6] Update를 누르면 호스트 모듈이 한 번 불리고, 못 열면 실패 문구가 선다", async () => {
  await boot({ content: { "app-policy.json": policy({ android: 7 }) }, globalProps: android(6) });
  const openStore = vi.fn<(callback: (payload: unknown) => void) => void>((callback) =>
    callback({ status: "failed" }),
  );
  hostModule(openStore);

  fireEvent.tap(
    within(screen.getByTestId("update-required-screen-update")).getByTestId("ui-lynx-button"),
    {},
  );
  await settle();

  expect(openStore).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId("update-required-screen-failure")).toBeInTheDocument();
  expect(screen.getByTestId("update-required-screen-title")).toBeInTheDocument();
});

// ------------------------------------------------------------------------- IU7 ~ IU9
// 강제 업데이트 화면의 이벤트가 그 기기의 사람에게 붙는다(ADR-0086 D6 개정 2026-11-30) — 저장된 세션의 사용자 ID,
// 없으면 저장소에 남는 기기 분석 ID로 **이벤트보다 먼저** 식별합니다. 세션 갱신 · 앱 진입은 그대로 0입니다.

/** 식별 · 이벤트를 한 줄로 적어 순서를 봅니다. */
function recordingAnalytics() {
  const log: string[] = [];
  const analyticsUser = {
    identify: (userId: string) => void log.push(`identify:${userId}`),
    reset: () => void log.push("reset"),
  };
  const onEntryEvent = (event: EntryEvent) => void log.push(`event:${event.name}`);
  return { log, analyticsUser, onEntryEvent };
}

const DEVICE_ID = /^device-[0-9a-f-]{36}$/;

test("[IU7] 저장된 세션이 있으면 그 사용자 ID로 식별한 뒤 이벤트를 낸다 — 세션 갱신은 하지 않는다", async () => {
  const { log, analyticsUser, onEntryEvent } = recordingAnalytics();
  const { store, urls } = await boot({
    content: { "app-policy.json": policy({ android: 7 }) },
    preStore: {
      [authSessionStorageKey]: serializeAuthSession({
        accessToken: jwtFor("user-update-7"),
        refreshToken: "stored-refresh-token",
        expiresAt: 1,
      }),
    },
    globalProps: android(6),
    analyticsUser,
    onEntryEvent,
  });

  expect(screen.getByTestId("update-required-screen-title")).toBeInTheDocument();
  expect(log).toEqual(["identify:user-update-7", "event:app_update_required_shown"]);
  expect(urls.some((url) => url.includes("grant_type=refresh_token"))).toBe(false);
  expect(store.has(analyticsDeviceIdStorageKey)).toBe(false);
});

test("[IU8] 세션이 없으면(비회원) 기기 분석 ID로 식별한 뒤 이벤트를 내고, 다음 실행도 같은 ID다", async () => {
  const first = recordingAnalytics();
  const { store } = await boot({
    content: { "app-policy.json": policy({ android: 7 }) },
    withoutSession: true,
    preStore: { [guestMarkerKey]: "1" },
    globalProps: android(6),
    analyticsUser: first.analyticsUser,
    onEntryEvent: first.onEntryEvent,
  });
  const deviceId = store.get(analyticsDeviceIdStorageKey) ?? "";

  expect(deviceId).toMatch(DEVICE_ID);
  expect(first.log).toEqual([`identify:${deviceId}`, "event:app_update_required_shown"]);
  expect(screen.getByTestId("update-required-screen-title")).toBeInTheDocument();

  cleanup();
  const second = recordingAnalytics();
  await boot({
    content: { "app-policy.json": policy({ android: 7 }) },
    withoutSession: true,
    preStore: { [guestMarkerKey]: "1", [analyticsDeviceIdStorageKey]: deviceId },
    globalProps: android(6),
    analyticsUser: second.analyticsUser,
    onEntryEvent: second.onEntryEvent,
  });

  expect(second.log).toEqual([`identify:${deviceId}`, "event:app_update_required_shown"]);
});

test("[IU9] 막지 않는 실행은 이 자리에서 식별하지 않고 기기 분석 ID도 짓지 않는다", async () => {
  const { log, analyticsUser } = recordingAnalytics();
  const { store } = await boot({
    content: { "app-policy.json": policy({ android: 7 }) },
    withoutSession: true,
    preStore: { [guestMarkerKey]: "1" },
    globalProps: android(7),
    analyticsUser,
  });

  expect(screen.getByTestId("ui-lynx-bottom-navigator-item-journey")).toBeInTheDocument();
  expect(log).toEqual([]);
  expect(store.has(analyticsDeviceIdStorageKey)).toBe(false);
});
