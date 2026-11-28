// 설정의 「Send feedback」 화면 계약입니다(ADR-0036). 구현 · JSX를 두지 않습니다.

import type { FeedbackRating } from "../../lib/feedback.contract";
import type { FeedbackDraftStore } from "./feedback-draft";

export type FeedbackScreenProps = {
  /** 보냅니다. 성공이면 `true` — 화면이 감사 문구로 바뀝니다. 실패면 폼이 그대로 남고 실패 문구가 섭니다. */
  readonly onSubmit: (rating: FeedbackRating, message: string) => Promise<boolean>;
  /** `설정으로` — 설정 탭 스택의 루트로 갑니다. */
  readonly onExit: () => void;
  /** 쓰던 별점 · 글을 남기는 곳입니다(QA I6-3). 없으면 앱 하나뿐인 보관함(`sessionFeedbackDraft`). */
  readonly draft?: FeedbackDraftStore;
  /** 셸이 비운 아래 안전 영역(pt)입니다 — 키보드 자리에서 뺍니다. 없으면 0. */
  readonly bottomInset?: number;
};

export type FeedbackStatus = "editing" | "sending" | "sent" | "failed";

export type FeedbackScreenTestId =
  | "feedback-screen-exit"
  | "feedback-screen-title"
  | "feedback-screen-scroll"
  | "feedback-screen-rating"
  | "feedback-screen-message"
  | "feedback-screen-send"
  | "feedback-screen-sent"
  | "feedback-screen-failed"
  | "feedback-screen-keyboard";
