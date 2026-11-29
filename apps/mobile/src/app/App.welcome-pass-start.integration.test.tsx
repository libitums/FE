import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@lynx-js/react/testing-library";

import type { AccountDeletionResult } from "../lib/account.contract";
import { authSessionStorageKey, saveAuthSession, serializeAuthSession } from "../lib/auth-session";
import { learningItemGuideSeenStorageKey } from "../lib/learning-item-guide";
import { allLearningItemGuidesSeenValue } from "../lib/learning-item-guide.test-support";
import { setRewardTicketPass, setWelcomeTicketPass } from "../lib/reward-ticket-pass";
import { ticketsUnlimited } from "../lib/unlimited-tickets";
import { clock12 } from "../lib/welcome-gift-time";
import { signupRewardTestIds as ids } from "../screens/signup-reward/signup-reward.contract";
import {
  flushRounds,
  installGuestHost,
  jwtFor,
  present,
  renderGuestApp,
  resetGuestHost,
} from "./test-helpers/guest-entry";
import { resetMessengerChatSource } from "./test-helpers/messenger-chat-app";
import { accountWiring } from "./account-wiring";
import { legacyPassedSeed, tutorialCoverDoneProgress } from "./test-helpers/progress-seed";

// `integration` 계층(WH-I1 ~ I9, ADR-0186 개정 5 — 사용자 결정 2026-11-29): 첫날 무제한은 튜토리얼(u00)을 끝낸 순간부터 1시간이다.
// 계정 생성 뒤 48시간 안에 처음 「회원 · 튜토리얼 끝냄」이 된 때를 계정마다 기기에 적고(`tutorial-at`), 지도에 시작 안내(보상 모달의
// 무제한 티켓 판 「1h」)를 한 번 세운다. 남은 시간 판은 분 단위다. 이행: 옛 앱이 적은 가입 보상 창 기록(`shown-at`)이 있으면 옛 끝(24시간)까지
// 그대로 두고 새로 주지 않는다. 가입 보상(서버 설정이 아직 100)은 모달 없이 지갑에만 — 창이 서지 않는다.
// 대역은 경계뿐(가입 보상 · 엽전 RPC · 저장소 · fetch · 계정 삭제 요청).

const HOUR = 3_600_000;
const isoHoursAgo = (hours: number): string => new Date(Date.now() - hours * HOUR).toISOString();
const shownKey = "libitum.welcome-pass.shown-at.u1";
const startedKey = "libitum.welcome-pass.tutorial-at.u1";
const noticedKey = "libitum.welcome-pass.noticed.u1";

const reward = vi.hoisted(() => ({ result: null as { granted: number; balance: number } | null }));
const deleteAccountMock = vi.hoisted(() => vi.fn<() => Promise<AccountDeletionResult>>());
vi.mock("../lib/account-deletion", async (original) => ({
  ...(await original<typeof import("../lib/account-deletion")>()),
  deleteAccount: deleteAccountMock,
}));
vi.mock("../lib/api-client", async (original) => ({
  ...(await original<typeof import("../lib/api-client")>()),
  signOutRemotely: async () => undefined,
}));
vi.mock("../lib/signup-reward-api", async (original) => ({
  ...(await original<typeof import("../lib/signup-reward-api")>()),
  signupRewardClient: () => ({ claim: async () => reward.result }),
}));
vi.mock("../lib/coin-wallet-api", async (original) => ({
  ...(await original<typeof import("../lib/coin-wallet-api")>()),
  coinClient: () => ({ claim: async () => null }),
}));

type Event = { name: string; [key: string]: unknown };

/** 로그인한 채 저장된 세션(u1)으로 켭니다 — 부팅 갱신 응답이 계정 생성 시각을 싣습니다. */
async function bootSignedIn(options: {
  readonly createdHoursAgo: number;
  readonly tutorialDone: boolean | "cover";
  readonly extra?: readonly (readonly [string, string])[];
  /** 부팅 전에 같은 기기에서 할 일(예: 이전 계정 탈퇴) — 저장소 대역이 깔린 뒤 부릅니다. */
  readonly before?: () => Promise<void>;
}): Promise<{ readonly store: Map<string, string>; readonly events: Event[] }> {
  const store = new Map<string, string>([
    [learningItemGuideSeenStorageKey, allLearningItemGuidesSeenValue],
    ...(options.extra ?? []),
  ]);
  // 이름 · 나라가 있는 계정입니다 — 없으면 다시 켤 때 ① 이름이 섭니다(QA F1-1).
  const host = installGuestHost({
    store,
    accountCreatedAt: isoHoursAgo(options.createdHoursAgo),
    serverProfile: { name: "Mina", countryCode: "KR" },
  });
  await options.before?.();
  store.set(
    authSessionStorageKey,
    serializeAuthSession({
      accessToken: jwtFor("u1"),
      refreshToken: "boot",
      expiresAt: 4_102_444_800_000,
    }),
  );
  const events: Event[] = [];
  const seed =
    options.tutorialDone === true
      ? { progressSeed: legacyPassedSeed }
      : options.tutorialDone === "cover"
        ? { progressSeed: { catalogProgress: tutorialCoverDoneProgress() } }
        : {};
  await renderGuestApp(host, {
    platform: "ios",
    appProps: {
      ...seed,
      episodeIntroEventSink: (event) => void events.push(event as never),
    },
  });
  await flushRounds();
  return { store, events };
}

const chip = () => screen.getByTestId("top-bar-tickets");
const timeLeft = () => {
  fireEvent.tap(chip(), {});
  return screen.getByTestId("unlimited-ticket-modal-days-left").textContent;
};
const tapGotIt = async () => {
  await act(async () => {
    fireEvent.tap(within(screen.getByTestId(ids.gotIt)).getByText(/./), {});
  });
  await flushRounds();
};
/** 끝 시각의 영어 표기(「tomorrow, 9:41 PM」의 시각 부분). */
const clockOf = (ms: number): string => {
  const date = new Date(ms);
  const parts = clock12(date.getHours(), date.getMinutes());
  return `${String(parts.hour)}:${parts.minutes} ${parts.pm ? "PM" : "AM"}`;
};

beforeEach(async () => {
  reward.result = null;
  deleteAccountMock.mockReset();
  await resetMessengerChatSource();
});
afterEach(() => {
  cleanup();
  resetGuestHost();
  setRewardTicketPass(0);
  setWelcomeTicketPass(0);
  (lynx as unknown as { __globalProps: unknown }).__globalProps = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("[WH-I1] 생성 두 시간 뒤 튜토리얼을 끝냈으면 그때부터 1시간 — 시작 기록 · 시작 안내(1h · 끝 시각) · 분 단위 남은 시간", async () => {
  reward.result = { granted: 100, balance: 100 }; // 서버 설정이 아직 100 — 창 없이 지갑에만
  const before = Date.now();
  const { store } = await bootSignedIn({ createdHoursAgo: 2, tutorialDone: true });

  const startedAt = Number(store.get(startedKey));
  expect(startedAt).toBeGreaterThanOrEqual(before);
  expect(startedAt).toBeLessThanOrEqual(Date.now() + 60_000);
  expect(store.has(shownKey)).toBe(false);
  // 시작 안내 — 무제한 티켓 판(1h), 엽전 줄 · 가입 문구 없음.
  const modal = screen.getByTestId(ids.modal);
  expect(screen.getByTestId(ids.ticketStage)).toBeInTheDocument();
  expect(screen.getByTestId(ids.amount).textContent).toBe("1h");
  expect(modal.textContent).toContain("WELCOME GIFT");
  expect(modal.textContent).toContain(`Every lesson is free until`);
  expect(modal.textContent).toContain(`${clockOf(startedAt + HOUR)}.`);
  expect(modal.textContent).not.toContain("Yeopjeon");
  expect(modal.textContent).not.toContain("You're signed up!");
  expect(ticketsUnlimited()).toBe(true);

  await tapGotIt();
  expect(present(ids.modal)).toBe(false);
  expect(store.get(noticedKey)).toBe("1");
  expect(chip()).not.toHaveTextContent(/\d/); // 무제한 칩
  expect(timeLeft()).toMatch(/^(60|59) minutes left$/);
  expect(screen.getByTestId("unlimited-ticket-modal-day-progress").textContent).toMatch(
    /^(60|59) of 60 minutes$/,
  );
});

test("[WH-I2] 튜토리얼을 끝내기 전에는 없다 — 칩은 숫자, 시작 기록 · 안내 없음", async () => {
  const { store } = await bootSignedIn({ createdHoursAgo: 2, tutorialDone: false });
  expect(present("journey-map-screen")).toBe(true);
  expect(present(ids.modal)).toBe(false);
  expect(ticketsUnlimited()).toBe(false);
  expect(chip()).toHaveTextContent(/^\d+$/);
  expect(store.has(startedKey)).toBe(false);
});

test("[WH-I3] 생성 48시간 뒤에야 튜토리얼을 끝냈으면(남용 상한) 없다 — 기록 · 안내 없음", async () => {
  const { store } = await bootSignedIn({ createdHoursAgo: 51, tutorialDone: true });
  expect(ticketsUnlimited()).toBe(false);
  expect(chip()).toHaveTextContent(/^\d+$/);
  expect(present(ids.modal)).toBe(false);
  expect(store.has(startedKey)).toBe(false);
});

test("[WH-I4] 이행 — 옛 앱의 24시간 창이 진행 중이면 옛 끝까지 그대로(1시간으로 줄지 않음) · 새 기록 · 안내 없음", async () => {
  const { store } = await bootSignedIn({
    createdHoursAgo: 5,
    tutorialDone: true,
    extra: [[shownKey, String(Date.now() - 3 * HOUR)]],
  });
  expect(present(ids.modal)).toBe(false);
  expect(ticketsUnlimited()).toBe(true);
  expect(store.has(startedKey)).toBe(false);
  expect(timeLeft()).toMatch(/^2[12] hours left$/);
});

test("[WH-I5] 이행 — 옛 24시간 창이 이미 끝났으면 새로 주지 않는다", async () => {
  const { store } = await bootSignedIn({
    createdHoursAgo: 31,
    tutorialDone: true,
    extra: [[shownKey, String(Date.now() - 30 * HOUR)]],
  });
  expect(present(ids.modal)).toBe(false);
  expect(ticketsUnlimited()).toBe(false);
  expect(chip()).toHaveTextContent(/^\d+$/);
  expect(store.has(startedKey)).toBe(false);
});

test("[WH-I6] 1시간이 이미 지났으면(다음 실행) 칩은 숫자 · 안내 없음 · 기록은 그대로", async () => {
  const startedAt = Date.now() - 61 * 60_000;
  const { store } = await bootSignedIn({
    createdHoursAgo: 3,
    tutorialDone: true,
    extra: [[startedKey, String(startedAt)]],
  });
  expect(present(ids.modal)).toBe(false);
  expect(ticketsUnlimited()).toBe(false);
  expect(chip()).toHaveTextContent(/^\d+$/);
  expect(store.get(startedKey)).toBe(String(startedAt));
});

test("[WH-I7] 안내를 이미 봤으면 다시 서지 않고, 남은 시간은 처음 기록부터 — 다시 켜도 늘지 않는다", async () => {
  const startedAt = Date.now() - 20 * 60_000;
  await bootSignedIn({
    createdHoursAgo: 3,
    tutorialDone: true,
    extra: [
      [startedKey, String(startedAt)],
      [noticedKey, "1"],
    ],
  });
  expect(present(ids.modal)).toBe(false);
  expect(ticketsUnlimited()).toBe(true);
  expect(timeLeft()).toMatch(/^(40|39) minutes left$/);
});

/** 탈퇴 뒤 같은 신원으로 다시 가입한 계정 — 서버가 지급하지 않는다(`identity_used`). */
const identityUsed = { granted: 0, balance: 0 };

test("[WH-I8] 탈퇴 → 같은 기기에서 다시 가입(튜토리얼 전) — 지운 계정의 기록이 새 계정에 섞이지 않고 칩은 숫자", async () => {
  reward.result = identityUsed;
  deleteAccountMock.mockResolvedValue({ status: "deleted" });
  const { store } = await bootSignedIn({
    createdHoursAgo: 0,
    tutorialDone: false,
    extra: [
      ["libitum.signup-reward.u-old", JSON.stringify({ amount: 100, shown: true })],
      ["libitum.welcome-pass.shown-at.u-old", String(Date.now() - 30 * HOUR)],
      ["libitum.welcome-pass.tutorial-at.u-old", String(Date.now() - 30 * HOUR)],
    ],
    before: async () => {
      saveAuthSession({
        accessToken: jwtFor("u-old"),
        refreshToken: "old",
        expiresAt: 4_102_444_800_000,
      });
      await accountWiring({
        analyticsUser: null,
        entryEventSink: null,
        leaveApp: () => undefined,
      }).onDeleteAccount();
    },
  });
  expect(deleteAccountMock).toHaveBeenCalledTimes(1);
  expect(ticketsUnlimited()).toBe(false);
  expect(chip()).toHaveTextContent(/^\d+$/);
  expect(store.has(startedKey)).toBe(false);
});

test("[WH-I9] 지급 0(재가입 identity_used)이어도 튜토리얼을 끝냈으면 1시간 — 가입 보상과 상관없다", async () => {
  reward.result = identityUsed;
  const { store } = await bootSignedIn({ createdHoursAgo: 1, tutorialDone: true });
  expect(store.has(startedKey)).toBe(true);
  expect(present(ids.modal)).toBe(true);
  expect(ticketsUnlimited()).toBe(true);
});
