// 고친 문장 다시 보내기 이벤트의 이름 · 견본(ADR-0129 개정 2026-11-30) — airbridge 매핑 표(`airbridge-events.test-support`)가 줄 수 한도
// 안에서 `chat-push-ask-events.test-support`의 묶음을 거쳐 가져다 씁니다. 모두 PostHog만(Airbridge로 나가지 않음).
import type { AnalyticsEvent } from "./analytics.contract";

export const chatCorrectionEventNames = [
  "chat_correction_resend_tapped",
  "chat_correction_resend_completed",
] as const;

export const chatCorrectionEventExamples = [
  {
    name: "chat_correction_resend_tapped",
    surface: "chat",
    daysSinceFirstOpen: "3",
    characterId: "mina",
    kind: "correction",
  },
  {
    name: "chat_correction_resend_completed",
    surface: "chat",
    daysSinceFirstOpen: "3",
    characterId: "mina",
    outcome: "not_latest",
  },
] as const satisfies readonly AnalyticsEvent[];
