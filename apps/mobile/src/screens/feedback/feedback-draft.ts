// 피드백 화면의 초안 보관과 키보드 자리 계산입니다(순수 · React 없음). QA I6-3: 키보드가 입력칸을 덮었고, 화면을
// 나갔다 오면 쓰던 글이 확인 없이 사라졌습니다 — 초안은 앱이 켜져 있는 동안 메모리에 남고, 보내기에 성공하면 비웁니다.

import type { FeedbackRating } from "../../lib/feedback.contract";

export type FeedbackDraft = {
  readonly rating: FeedbackRating | null;
  readonly message: string;
};

export type FeedbackDraftStore = {
  readonly read: () => FeedbackDraft;
  readonly write: (draft: FeedbackDraft) => void;
  readonly clear: () => void;
};

export const emptyFeedbackDraft: FeedbackDraft = { rating: null, message: "" };

export function createFeedbackDraftStore(): FeedbackDraftStore {
  let draft = emptyFeedbackDraft;
  return {
    read: () => draft,
    write: (next) => {
      draft = next;
    },
    clear: () => {
      draft = emptyFeedbackDraft;
    },
  };
}

/** 앱이 쓰는 하나뿐인 초안 보관함입니다 — 앱을 끄면 사라집니다. */
export const sessionFeedbackDraft: FeedbackDraftStore = createFeedbackDraftStore();

/** 이 높이 이하의 키보드는 자리를 잡지 않습니다 — 외부 키보드의 도구 줄만 선 경우입니다(에피소드 설문과 같은 값). */
const KEYBOARD_UP_MIN_HEIGHT = 64;
/** 화면 아래 여백(`layout-screen-padding-bottom` 24) + 스크롤과 자리 사이 열 간격(`layout-gap-block` 16)입니다. */
const SCREEN_BOTTOM_CLEARANCE = 40;

/**
 * 스크롤 아래에 비울 높이입니다. 호스트가 화면을 줄이지 않으므로 키보드 높이만큼 스크롤을 줄여야 입력칸 · Send가 키보드
 * 위에 섭니다. 셸이 이미 비운 아래 안전 영역과 화면 아래 여백 · 열 간격은 뺍니다. 던지지 않습니다.
 */
export function feedbackKeyboardSpace(keyboardHeight: number, bottomInset: number): number {
  if (!Number.isFinite(keyboardHeight) || keyboardHeight <= KEYBOARD_UP_MIN_HEIGHT) return 0;
  const inset = Number.isFinite(bottomInset) && bottomInset > 0 ? bottomInset : 0;
  return Math.max(0, keyboardHeight - inset - SCREEN_BOTTOM_CLEARANCE);
}
