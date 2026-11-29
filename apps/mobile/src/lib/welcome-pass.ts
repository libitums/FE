// 첫날 무제한 티켓 — 회원만(ADR-0186 개정 1). 개정 5(2026-11-29): 튜토리얼(u00)을 끝낸 순간부터 1시간 동안 레슨이 티켓을 쓰지
// 않습니다. 시작은 계정 생성 뒤 48시간 안에 처음 「회원 · 튜토리얼 끝냄」이 된 때이고, 그 시각은 앱 결선(`app/welcome-pass-record`)이
// 기기에 적습니다. 이행: 옛 앱이 적은 가입 보상 창 기록(24시간, 개정 4)이 있으면 그 끝까지 그대로 두고 새로 주지 않습니다.
// 비회원 · 로그아웃은 받지 않고, 활성 구독이 있으면(요금제 종류 무관) 없습니다(개정 2). 순수 함수만 있습니다.

import type { AuthSession } from "./auth-session.contract";
import type { SubscriptionState } from "./plan-access";
import type { UnlimitedPass } from "./unlimited-pass";

const HOUR_MS = 3_600_000;

/** 첫날 무제한의 길이(개정 5) — 1시간. */
export const WELCOME_PASS_MS = HOUR_MS;
/** 옛 앱(개정 4)의 길이 — 옛 창 기록으로 이어지는 사람만 씁니다. */
export const LEGACY_WELCOME_PASS_MS = 24 * HOUR_MS;
/** 남용 상한 — 계정 생성 뒤 이 안에서만 시작합니다(옛 창 기록도 같은 상한). */
export const WELCOME_START_CAP_MS = 48 * HOUR_MS;

/** 세션 → 계정 생성 시각. 비회원(세션 없음)이거나 생성 시각을 모르면 null. 순수. */
export function welcomePassStartOf(session: AuthSession | null): number | null {
  return session?.accountCreatedAt ?? null;
}

/** 첫날 무제한의 시작 · 끝. */
export type WelcomeWindow = { readonly startedAtMs: number; readonly endsAtMs: number };

/** 첫날 무제한을 정하는 기기 · 세션 값들. */
export type WelcomePassBasis = {
  /** 세션의 계정 생성 시각 — 비회원 · 모르면 null. */
  readonly accountCreatedAt: number | null;
  /** 옛 앱이 적은 가입 보상 창이 선 시각(`shown-at`, 개정 4) — 없으면 null. 새 앱은 읽기만 합니다. */
  readonly legacyShownAtMs: number | null;
  /** 새 앱이 적은 시작(튜토리얼을 끝낸 때) — 없으면 null. */
  readonly startedAtMs: number | null;
};

const withinCap = (at: number, created: number): boolean =>
  at >= created && at - created <= WELCOME_START_CAP_MS;

/**
 * 이행 규칙과 시작 창(개정 5). 옛 창 기록이 있으면 옛 규칙 그대로(48시간 안이면 창이 선 때부터 24시간, 아니면 계정 생성부터 24시간 —
 * 이미 끝남). 없으면 새 시작 기록부터 1시간. 기록이 없거나 믿을 수 없으면(생성보다 앞 · 상한 뒤) null. 생성 시각을 모르면 null. 순수.
 */
export function welcomeWindowOf(basis: WelcomePassBasis): WelcomeWindow | null {
  const created = basis.accountCreatedAt;
  if (created === null) return null;
  const legacy = basis.legacyShownAtMs;
  if (legacy !== null) {
    const start = withinCap(legacy, created) ? legacy : created;
    return { startedAtMs: start, endsAtMs: start + LEGACY_WELCOME_PASS_MS };
  }
  const start = basis.startedAtMs;
  if (start === null || !withinCap(start, created)) return null;
  return { startedAtMs: start, endsAtMs: start + WELCOME_PASS_MS };
}

/**
 * 지금 시작을 적어야 하나 — 회원(생성 시각 앎) · 튜토리얼 끝냄 · 생성 뒤 48시간 안 · 옛 창 기록도 새 기록도 없음. 옛 창 기록이 있는
 * 사람은 이미 받았으므로(끝났어도) 새로 주지 않습니다. 순수.
 */
export function welcomeStartDue(
  basis: WelcomePassBasis,
  tutorialDone: boolean,
  nowMs: number,
): boolean {
  const created = basis.accountCreatedAt;
  if (created === null || !tutorialDone) return false;
  if (basis.legacyShownAtMs !== null || basis.startedAtMs !== null) return false;
  return withinCap(nowMs, created);
}

/**
 * 머리 칩 · 무제한 모달이 그릴 첫날 이용권 — 없거나 끝났으면 undefined. 구독 중이거나 구독 상태를 아직 모르면 그리지 않습니다
 * (개정 2 — 구독자에게 뜨지 않고, 첫날 칩이 잠깐 섰다 바뀌지 않게). 순수.
 */
export function welcomePassOf(
  span: WelcomeWindow | null,
  nowMs: number,
  subscription: SubscriptionState,
): UnlimitedPass | undefined {
  if (span === null || subscription !== "none") return undefined;
  return span.endsAtMs > nowMs ? { kind: "timed", ...span } : undefined;
}

/**
 * 티켓 판정(`ticketsUnlimited`)이 읽는 첫날 끝 시각 — 없으면 0. 구독 중이면 0. 구독 상태를 모르는 동안은 그대로 둡니다 — 판정이
 * 늦어도 티켓을 쓰지 않는 쪽이 사용자에게 손해가 없습니다. 순수.
 */
export function welcomeTicketUntilMs(
  span: WelcomeWindow | null,
  subscription: SubscriptionState,
): number {
  return span === null || subscription === "active" ? 0 : span.endsAtMs;
}

/**
 * 시작 안내(튜토리얼 뒤 지도의 「1h」 창)를 세울 때인가 — 새 규칙으로 시작했고(옛 창 기록으로 이어지는 사람은 옛 창에서 이미 알았음) ·
 * 이 기기에서 아직 안 봤고 · 지금 이용권이 그려질 때(끝남 · 구독 중 · 모름이면 없음). 순수.
 */
export function welcomeNoticeDue(
  basis: WelcomePassBasis,
  noticed: boolean,
  pass: UnlimitedPass | undefined,
): boolean {
  if (basis.legacyShownAtMs !== null || basis.startedAtMs === null) return false;
  return !noticed && pass !== undefined;
}

/** 두 시간 한정 이용권 가운데 늦게 끝나는 쪽 — 머리 칩은 하나만 그립니다. 순수. */
export function laterTimedPass(
  a: UnlimitedPass | undefined,
  b: UnlimitedPass | undefined,
): UnlimitedPass | undefined {
  if (a?.kind !== "timed") return b;
  if (b?.kind !== "timed") return a;
  return b.endsAtMs > a.endsAtMs ? b : a;
}
