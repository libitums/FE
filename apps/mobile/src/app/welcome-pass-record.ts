// 첫날 무제한(ADR-0186 개정 4 · 5)이 읽는 기기 기록 — 계정마다 따로(가입 보상 기록 `libitum.signup-reward.<uid>`와 같은 꼴).
// - 옛 창 기록 `shown-at`: 옛 앱이 가입 보상 창이 선 시각을 적은 것(24시간의 시작). 새 앱은 읽기만 합니다(이행 — 옛 끝까지 유지).
// - 새 시작 기록 `tutorial-at`: 새 앱이 「회원 · 튜토리얼 끝냄」을 처음 본 시각(1시간의 시작).
// - 안내 기록 `noticed`: 튜토리얼 뒤 「1h」 안내를 이 기기에서 봤는지.
// 서버로 가지 않고 로그아웃에 남습니다(로그아웃하면 세션이 없어 이용권도 없음 — D3).

import { loadAuthSession } from "../lib/auth-session";
import { getItem, isStorageAvailable, setItem } from "../lib/storage";
import { welcomePassStartOf, type WelcomePassBasis } from "../lib/welcome-pass";
import { progressUserId } from "./pending-learning-progress";

export const welcomePassShownStorageKey = (userId: string): string =>
  `libitum.welcome-pass.shown-at.${userId}`;
export const welcomePassStartedStorageKey = (userId: string): string =>
  `libitum.welcome-pass.tutorial-at.${userId}`;
export const welcomePassNoticedStorageKey = (userId: string): string =>
  `libitum.welcome-pass.noticed.${userId}`;

/** 저장값 → 시각(ms). 양의 정수가 아니면 null. 순수. */
export function welcomePassShownFrom(raw: string | null): number | null {
  if (raw === null || !/^\d+$/.test(raw.trim())) return null;
  const value = Number(raw.trim());
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/** 지금 로그인한 계정의 기록 — 비회원이면 생성 시각이 없습니다. */
export type WelcomePassRead = { readonly basis: WelcomePassBasis; readonly noticed: boolean };

export type WelcomePassStore = {
  readonly read: () => WelcomePassRead;
  /** 시작을 적습니다 — 이미 있으면 그대로(다시 불러도 늘지 않음). */
  readonly markStarted: (atMs: number) => void;
  /** 시작 안내를 봤다고 적습니다. */
  readonly markNoticed: () => void;
};

const nobody: WelcomePassRead = {
  basis: { accountCreatedAt: null, legacyShownAtMs: null, startedAtMs: null },
  noticed: false,
};

const readMs = (key: string): number | null =>
  isStorageAvailable() ? welcomePassShownFrom(getItem(key)) : null;

/** 기기 저장소 판 — background(효과 · 핸들러)에서만 부릅니다. */
export function deviceWelcomePassStore(): WelcomePassStore {
  return {
    read: () => {
      "background only";
      try {
        const accountCreatedAt = welcomePassStartOf(loadAuthSession());
        const userId = progressUserId();
        if (accountCreatedAt === null || userId === null) return nobody;
        return {
          basis: {
            accountCreatedAt,
            legacyShownAtMs: readMs(welcomePassShownStorageKey(userId)),
            startedAtMs: readMs(welcomePassStartedStorageKey(userId)),
          },
          noticed: isStorageAvailable() && getItem(welcomePassNoticedStorageKey(userId)) === "1",
        };
      } catch {
        return nobody;
      }
    },
    markStarted: (atMs) => {
      "background only";
      try {
        const userId = progressUserId();
        if (userId === null || !isStorageAvailable()) return;
        const key = welcomePassStartedStorageKey(userId);
        if (readMs(key) === null) setItem(key, String(Math.round(atMs)));
      } catch {
        // 적지 못하면 시작이 없습니다(이용권 없음) — 화면을 막지 않습니다.
      }
    },
    markNoticed: () => {
      "background only";
      try {
        const userId = progressUserId();
        if (userId !== null && isStorageAvailable())
          setItem(welcomePassNoticedStorageKey(userId), "1");
      } catch {
        // 적지 못하면 다음 실행에 이용권이 남아 있을 때 한 번 더 섭니다.
      }
    },
  };
}
