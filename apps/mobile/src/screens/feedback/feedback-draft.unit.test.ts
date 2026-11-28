import { expect, test } from "vitest";

import {
  createFeedbackDraftStore,
  emptyFeedbackDraft,
  feedbackKeyboardSpace,
} from "./feedback-draft";

// `unit` 계층: 피드백 화면의 초안 보관(QA I6-3 — 나갔다 오면 쓰던 글이 사라짐)과 키보드 자리 계산.

test("[FD1] 새 보관함은 빈 초안을 돌려준다", () => {
  expect(createFeedbackDraftStore().read()).toEqual(emptyFeedbackDraft);
  expect(emptyFeedbackDraft).toEqual({ rating: null, message: "" });
});

test("[FD2] 쓴 초안을 그대로 읽고, 비우면 빈 초안이다", () => {
  const store = createFeedbackDraftStore();
  store.write({ rating: 4, message: "More lessons please" });
  expect(store.read()).toEqual({ rating: 4, message: "More lessons please" });
  store.clear();
  expect(store.read()).toEqual(emptyFeedbackDraft);
});

test("[FD3] 보관함끼리 섞이지 않는다", () => {
  const a = createFeedbackDraftStore();
  const b = createFeedbackDraftStore();
  a.write({ rating: 2, message: "x" });
  expect(b.read()).toEqual(emptyFeedbackDraft);
});

test("[FK1] 키보드 자리는 키보드 높이에서 아래 안전 영역과 화면 아래 여백 · 열 간격(40)을 뺀 값이다", () => {
  expect(feedbackKeyboardSpace(336, 34)).toBe(262);
  expect(feedbackKeyboardSpace(300, 0)).toBe(260);
});

test("[FK2] 키보드가 없거나 작으면(64 이하 — 외부 키보드 도구줄) · 값이 이상하면 0이다", () => {
  expect(feedbackKeyboardSpace(0, 34)).toBe(0);
  expect(feedbackKeyboardSpace(64, 0)).toBe(0);
  expect(feedbackKeyboardSpace(Number.NaN, 0)).toBe(0);
  expect(feedbackKeyboardSpace(-10, 0)).toBe(0);
  expect(feedbackKeyboardSpace(70, 34)).toBe(0);
});
