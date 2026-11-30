// 강제 업데이트 화면의 식별입니다(ADR-0086 D6 개정 2026-11-30). 막힌 실행은 세션 갱신(`storeSignedInSession`의
// `identify`)에 닿지 않아, 그대로 두면 `app_update_required_shown`이 실행마다 새 익명 ID · 사람 없음으로 나갑니다.
// 그래서 이벤트 **앞에서** 저장된 세션의 사용자 ID만 읽어 식별합니다(토큰을 읽기만 하고 갱신하지 않습니다).
// 세션이 없으면(비회원 · 로그인 전) 식별하지 않습니다 — 익명 ID를 기기에 두지 않는다는 ADR-0029 D8 그대로입니다.

import type { AnalyticsUser } from "../lib/analytics-user.contract";
import { progressUserId } from "./pending-learning-progress";

/** 던지지 않습니다 — 식별의 실패는 강제 업데이트 화면을 막지 않습니다. */
export function identifyForUpdateRequired(analyticsUser: AnalyticsUser | null): void {
  if (analyticsUser === null) {
    return;
  }
  try {
    const userId = progressUserId();
    if (userId !== null) {
      analyticsUser.identify(userId);
    }
  } catch {
    // 분석은 화면을 막지 않습니다.
  }
}
