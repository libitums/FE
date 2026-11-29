// 보상 모달의 계약입니다 — 푸시 캠페인 보상(ADR-0175) · Chat Plus 첫 구독 보너스(ADR-0196) · 첫날 무제한 시작 안내(ADR-0186 개정 5).
// 처음은 가입 보상(ADR-0174, 시안 Reward · Wallet)의 틀이고, 가입 권유 카드 · 가입 보상 창 · 선물 두 줄은 2026-11-29 걷어냈습니다.

import type { WelcomeGiftEnd } from "../../lib/welcome-gift-time";

export const signupRewardTestIds = {
  modal: "signup-reward-modal",
  amount: "signup-reward-amount",
  gotIt: "signup-reward-got-it",
  /** 무제한 티켓 보상의 무대(ADR-0175) — 주황 무한 기호 · 티켓 톡. */
  ticketStage: "reward-ticket-stage",
} as const;

/** 모달 금액 줄의 엽전 — 날기의 출발점입니다. */
export const signupRewardCoinSourceId = "signup-reward-coin-source";

/** 엽전 보상 모달이 받는 것(구독 보너스 · 틀 공통). */
export type SubscriptionBonusModalProps = {
  readonly amount: number;
  /** 날아갈 곳 — 지도 머리 엽전 칩 아이콘의 id. */
  readonly coinTargetId: string;
  /** 엽전이 하나 닿을 때마다(닿은 수 · 전체 수). */
  readonly onCoinLanded?: (landed: number, of: number) => void;
  /** 「Got it」을 눌러 날기가 시작될 때(움직임 줄이기면 부르지 않음). */
  readonly onFlightStart?: () => void;
  /** 마지막 엽전이 닿은 뒤(움직임 줄이기면 곧바로) — 닫기. */
  readonly onDone: () => void;
};

/** 보상 모달이 그리는 보상(ADR-0175) — 엽전은 금액이 오르고 칩으로 날고, 무제한 티켓은 시간을 보이고 곧바로 닫힙니다. */
export type RewardModalReward =
  | { readonly kind: "coins"; readonly amount: number }
  | { readonly kind: "tickets"; readonly hours: number };

/** 보상 모달 틀(엽전 출시 모달과 같은 막 · 흰 상자 · 위 알약 · Got it). */
export type RewardModalProps = Omit<SubscriptionBonusModalProps, "amount"> & {
  readonly tag: string;
  readonly title: string;
  /** 제목 아래 보조문 — 없으면 null. */
  readonly body: string | null;
  readonly reward: RewardModalReward;
};

/** 첫날 무제한 시작 안내(ADR-0186 개정 5) — 끝 시각(오늘 · 내일 + 시:분, 모르면 null)과 닫기. */
export type WelcomePassNoticeProps = {
  readonly end: WelcomeGiftEnd | null;
  readonly onDone: () => void;
};
