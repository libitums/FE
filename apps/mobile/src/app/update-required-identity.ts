// 강제 업데이트 화면의 식별입니다(ADR-0086 D6 개정 2026-11-30). 막힌 실행은 세션 갱신(`storeSignedInSession`의
// `identify`)에 닿지 않아, 그대로 두면 `app_update_required_shown`이 실행마다 새 익명 ID · 사람 없음으로 나갑니다.
// 그래서 이벤트 **앞에서** 기기에 남은 것만 읽어 식별합니다 — 저장된 세션의 사용자 ID(토큰을 읽기만 하고 갱신하지
// 않습니다), 없으면 기기 분석 ID. 분석 자리가 없으면 아무것도 읽거나 적지 않습니다.

import type { AnalyticsUser } from "../lib/analytics-user.contract";
import { loadOrCreateAnalyticsDeviceId } from "../lib/analytics-device-id";
import { progressUserId } from "./pending-learning-progress";

/** 던지지 않습니다 — 식별의 실패는 강제 업데이트 화면을 막지 않습니다. */
export function identifyForUpdateRequired(analyticsUser: AnalyticsUser | null): void {
  if (analyticsUser === null) {
    return;
  }
  try {
    analyticsUser.identify(progressUserId() ?? loadOrCreateAnalyticsDeviceId());
  } catch {
    // 분석은 화면을 막지 않습니다.
  }
}
