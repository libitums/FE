// 교정 카드 · 다시 보내기 · 답 평가의 계약입니다(ADR-0129) — 서버 고정 카드(컴패니언 명세 §4.2) · companion_rate_message 모양.

/** 연필 카드의 종류 — 고침 · 더 자연스러운 말 · 모국어 → 한국어. 제목이 이것을 말한다. */
export type ChatCorrectionKind = "correction" | "better" | "l1_to_ko";
export type ChatCorrectionChange = { readonly start: number; readonly end: number };
/** 고친 곳 하나 — 원래 조각 · 고친 조각 · 이유(사용자 언어). */
export type ChatCorrectionItem = {
  readonly original: string;
  readonly corrected: string;
  readonly reason: string;
};
/** 더 나은 표현 — 글 · 뜻 · 설명(사용자 언어). */
export type ChatBetter = {
  readonly text: string;
  readonly meaning: string;
  readonly explanation: string;
};
export type ChatCorrection = {
  readonly kind: ChatCorrectionKind;
  /** 올바른 문장 전체. */
  readonly corrected: string;
  /** `corrected` 안 바뀐 범위(코드 포인트) — 앱이 강조에 쓴다. */
  readonly changes: readonly ChatCorrectionChange[];
  readonly items: readonly ChatCorrectionItem[];
  readonly better: ChatBetter | null;
  /** `corrected`의 뜻. l1_to_ko는 늘 있다. */
  readonly meaning: string | null;
};

/** 👎 이유 — 서버 p_reasons 다섯. */
export type ChatRatingReason =
  | "awkward_korean"
  | "out_of_character"
  | "too_hard"
  | "uncomfortable"
  | "other";
export type ChatRating =
  | { readonly value: "up" }
  | {
      readonly value: "down";
      readonly reasons: readonly ChatRatingReason[];
      /** 0~200자, 없으면 null. */
      readonly note: string | null;
    };

/** 메신저 문구 표의 `feedback` 칸입니다. */
export type FeedbackCopy = {
  readonly titles: Readonly<Record<ChatCorrectionKind, string>>;
  readonly sendCorrected: string;
  readonly sendInKorean: string;
  readonly cardLabel: (title: string, text: string, detail: string) => string;
  readonly good: string;
  readonly bad: string;
  readonly goodSelected: string;
  readonly badSelected: string;
  readonly liked: string;
  readonly flagged: string;
  readonly sheet: {
    readonly title: string;
    readonly body: (name: string) => string;
    readonly reasons: Readonly<Record<ChatRatingReason, (name: string) => string>>;
    readonly reportPrompt: string;
    readonly report: string;
    readonly noteLabel: string;
    readonly notePlaceholder: string;
    readonly send: string;
    readonly close: string;
  };
};

const feedback = (suffix: string): string => `messenger-chat-${suffix}`;

export const chatFeedbackTestIds = {
  card: feedback("fix-card"),
  cardContent: feedback("fix-card-content"),
  cardTitle: feedback("fix-card-title"),
  cardSegment: (index: number): string => feedback(`fix-card-seg-${index}`),
  cardItem: (index: number): string => feedback(`fix-card-item-${index}`),
  cardBetter: feedback("fix-card-better"),
  cardMeaning: feedback("fix-card-meaning"),
  resend: feedback("fix-card-resend"),
  ratingGood: feedback("rating-good"),
  ratingBad: feedback("rating-bad"),
  ratingResult: feedback("rating-result"),
  sheet: feedback("rating-sheet"),
  sheetReason: (reason: ChatRatingReason): string => feedback(`rating-reason-${reason}`),
  sheetReport: feedback("rating-report"),
  sheetNote: feedback("rating-note"),
} as const;

/** 채팅 단어(ADR-0170) — 이번 메시지로 새로 센 배운 단어 · 교정이 짚어 아직 안 센 단어 · 이번 주 합. 서버 교정 카드의 `chatWords`. */
export type ChatWord = { readonly id: string; readonly surface: string };
export type ChatWordsResult = {
  readonly counted: readonly ChatWord[];
  readonly pending: readonly ChatWord[];
  readonly weekTotal: number;
};

/**
 * 서버 방의 고친 문장 다시 보내기(`replaces_message_id`) 결과입니다(ADR-0129 개정 2026-11-30) — 제품 이벤트 값. sent = 서버가 받아 옛 턴을
 * 숨김, not_latest = 409(그 글이 이미 마지막이 아님), no_coins = 엽전 · 체험 부족, not_sent = 받지 못함(Not sent로 남아 다시 보냄), failed = 그 밖.
 */
export type ChatResendOutcome = "sent" | "not_latest" | "no_coins" | "not_sent" | "failed";
export type ChatResendSettled = {
  readonly characterId: string;
  readonly outcome: ChatResendOutcome;
};
