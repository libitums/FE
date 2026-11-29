// 채팅 알림 권한 카드 이벤트의 이름 · 견본(ADR-0197 D4) — airbridge 매핑 표(`airbridge-events.test-support`)가 줄 수 한도 안에서
// 가져다 씁니다. 모두 PostHog만(Airbridge로 나가지 않음).
import type { AnalyticsEvent } from "./analytics.contract";
import {
  chatCorrectionEventExamples,
  chatCorrectionEventNames,
} from "./chat-correction-events.test-support";
import {
  chatReplyToastEventExamples,
  chatReplyToastEventNames,
} from "./chat-reply-toast-events.test-support";

export const chatPushAskEventNames = [
  "chat_push_ask_shown",
  "chat_push_ask_tapped",
  "chat_push_ask_answered",
] as const;

export const chatPushAskEventExamples = [
  {
    name: "chat_push_ask_shown",
    surface: "chat",
    daysSinceFirstOpen: "1",
    characterId: "owner",
    count: "1",
  },
  {
    name: "chat_push_ask_tapped",
    surface: "chat",
    daysSinceFirstOpen: "1",
    characterId: "owner",
    choice: "turn_on",
  },
  {
    name: "chat_push_ask_answered",
    surface: "chat",
    daysSinceFirstOpen: "1",
    characterId: "owner",
    result: "allowed",
  },
] as const satisfies readonly AnalyticsEvent[];

/** 매핑 표가 한 줄로 받는 채팅 묶음 — 알림 권한 카드 + 답장 도착 토스트(ADR-0200) + 고친 문장 다시 보내기(ADR-0129 개정 2026-11-30). */
export const chatNoticeEventNames = [
  ...chatPushAskEventNames,
  ...chatReplyToastEventNames,
  ...chatCorrectionEventNames,
] as const;
export const chatNoticeEventExamples = [
  ...chatPushAskEventExamples,
  ...chatReplyToastEventExamples,
  ...chatCorrectionEventExamples,
] as const satisfies readonly AnalyticsEvent[];
