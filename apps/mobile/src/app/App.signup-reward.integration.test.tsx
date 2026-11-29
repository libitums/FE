import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@lynx-js/react/testing-library";

import { App } from "./App";
import { learningItemGuideSeenStorageKey } from "../lib/learning-item-guide";
import { allLearningItemGuidesSeenValue } from "../lib/learning-item-guide.test-support";
import { authSessionStorageKey, serializeAuthSession } from "../lib/auth-session";
import { launchTestIds as launch } from "../screens/launch/launch.contract";
import { signupRewardTestIds as ids } from "../screens/signup-reward/signup-reward.contract";
import {
  flush,
  flushRounds,
  guestMarkerKey,
  installGuestHost,
  present,
  renderGuestApp,
  resetGuestHost,
  tapButtonIn,
} from "./test-helpers/guest-entry";
import { openTab, resetMessengerChatSource } from "./test-helpers/messenger-chat-app";
import { legacyPassedSeed } from "./test-helpers/progress-seed";
import { renderSignedInApp, signedInBootSession } from "./test-helpers/signed-in-app";

// `integration` 계층(SR-I1 ~ I5): 가입 보상(ADR-0174, 개정 2026-11-29) — 손님 카드 · 보상 모달 · 엽전 날기가 없다. 로그인한 계정은
// 서버에 한 번 묻고(설정이 아직 100이면 지급), 받은 몫은 지갑 칩에만 들어간다.
// 서버 경계(companion_claim_signup_reward · companion_claim_coins)만 목.

const calls = vi.hoisted(() => ({ order: [] as string[] }));
const reward = vi.hoisted(() => ({
  result: { granted: 100, balance: 100 } as { granted: number; balance: number } | null,
}));
const coins = vi.hoisted(() => ({
  result: { learning: 0, bonus: 100, balance: 200, newAccount: false } as {
    learning: number;
    bonus: number;
    balance: number;
    newAccount: boolean;
  } | null,
}));
vi.mock("../lib/signup-reward-api", async (original) => ({
  ...(await original<typeof import("../lib/signup-reward-api")>()),
  signupRewardClient: () => ({
    claim: async () => {
      calls.order.push("signup");
      return reward.result;
    },
  }),
}));
vi.mock("../lib/coin-wallet-api", async (original) => ({
  ...(await original<typeof import("../lib/coin-wallet-api")>()),
  coinClient: () => ({
    claim: async () => {
      calls.order.push("coins");
      return coins.result;
    },
  }),
}));

type Event = { name: string; [key: string]: unknown };
const named = (events: readonly Event[], prefix: string) =>
  events.filter((event) => event.name.startsWith(prefix));

beforeEach(async () => {
  calls.order = [];
  reward.result = { granted: 100, balance: 100 };
  coins.result = { learning: 0, bonus: 100, balance: 200, newAccount: false };
  await resetMessengerChatSource();
});
afterEach(() => {
  cleanup();
  resetGuestHost();
  (lynx as unknown as { __globalProps: unknown }).__globalProps = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("SR-I1 손님 지도엔 가입 권유 카드가 없다(개정 2026-11-29) — 묻지도 않고 카드 이벤트도 없다", async () => {
  const host = installGuestHost({
    store: new Map([
      [guestMarkerKey, "1"],
      [learningItemGuideSeenStorageKey, allLearningItemGuidesSeenValue],
    ]),
  });
  const events: Event[] = [];
  await renderGuestApp(host, {
    platform: "ios",
    appProps: {
      progressSeed: legacyPassedSeed,
      episodeIntroEventSink: (event) => void events.push(event as never),
    },
  });
  openTab("journey");
  await flush();

  expect(present("journey-map-screen")).toBe(true);
  expect(screen.queryByText("Get 100 Yeopjeon free")).toBeNull();
  expect(screen.queryByText("Sign up")).toBeNull();
  expect(present(ids.modal)).toBe(false);
  expect(calls.order).toEqual([]);
  expect(named(events, "signup_reward")).toEqual([]);
});

const memberStore = () =>
  new Map([
    [authSessionStorageKey, serializeAuthSession(signedInBootSession)],
    [learningItemGuideSeenStorageKey, allLearningItemGuidesSeenValue],
  ]);
const base64Url = (value: unknown): string =>
  btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
// 시험 표시가 없는 회원 토큰 — 진행 읽기가 끝나려면 새로 받은 토큰이 있어야 한다(App.launch-coins와 같은 꼴).
const memberToken = `${base64Url({ alg: "none" })}.${base64Url({ sub: "member-1", app_metadata: {} })}.sig`;
const boot = (store: Map<string, string>) => ({
  refreshedAccessToken: memberToken,
  loadProgress: async () => ({ status: 200, body: "null" }),
  storageModule: {
    get: (key: string) => store.get(key) ?? null,
    set: (key: string, value: string) => void store.set(key, value),
    remove: (key: string) => void store.delete(key),
  },
});

test("SR-I2 새 계정 회원: 서버가 아직 100을 주면 모달 · 날기 없이 지갑 칩에 들어가고, 다음 실행엔 묻지 않는다", async () => {
  coins.result = null; // 출시 지급 물음 실패 — 칩은 가입 보상 응답의 잔액
  const store = memberStore();
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />, boot(store));
  await flushRounds(4);
  expect(calls.order[0]).toBe("signup");
  expect(present(ids.modal)).toBe(false);
  expect(screen.getByTestId("top-bar-coins")).toHaveTextContent("100");
  // 이 기기에서 끝난 것으로 — 모달 대기가 아니다.
  expect(JSON.parse(store.get("libitum.signup-reward.member-1") ?? "null")).toEqual({
    amount: 100,
    shown: true,
  });

  cleanup();
  calls.order = [];
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />, boot(store));
  await flushRounds(4);
  expect(present(ids.modal)).toBe(false);
  expect(calls.order).not.toContain("signup");
});

test("SR-I3 기존 회원(지급 0)은 모달 없이 엽전 출시 모달이 그대로 — 가입 보상을 먼저 묻는다", async () => {
  reward.result = { granted: 0, balance: 0 };
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />, boot(memberStore()));
  await flushRounds(4);
  expect(present(ids.modal)).toBe(false);
  expect(present(launch.coins)).toBe(true);
  expect(calls.order.slice(0, 2)).toEqual(["signup", "coins"]);
});

test("SR-I4 가입 보상과 출시 보너스를 둘 다 받으면 가입 모달 없이 출시 모달이 곧바로 — 묻는 차례는 가입 보상이 먼저", async () => {
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />, boot(memberStore()));
  await flushRounds(4);
  expect(present(ids.modal)).toBe(false);
  expect(present(launch.coins)).toBe(true);
  expect(calls.order.slice(0, 2)).toEqual(["signup", "coins"]);
});

test("SR-I5 새 계정은 출시 보너스가 없어(ADR-0174) 가입 모달 · 엽전 출시 모달 없이 채팅 모달만", async () => {
  coins.result = { learning: 10, bonus: 0, balance: 110, newAccount: true };
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />, boot(memberStore()));
  await flushRounds(4);
  expect(calls.order).toContain("coins");
  expect(present(ids.modal)).toBe(false);
  expect(present(launch.coins)).toBe(false);
  expect(present(launch.chat)).toBe(true);
});
