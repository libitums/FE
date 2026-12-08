// 스토어 이벤트 → PostHog 서버 이벤트(ADR-0222). 구독의 시작 · 갱신 · 해지 · 만료는 앱이 아니라 RevenueCat 웹훅만 압니다 —
// 갱신 · 만료는 앱이 꺼져 있을 때 나고, 해지는 스토어 설정에서 합니다. 그래서 웹훅이 DB에 반영한 뒤 같은 사용자 ID로 한 번 보냅니다.
// 앱의 `distinct_id`가 로그인 사용자 ID라(ADR-0029) DB가 고른 사용자 uuid를 그대로 쓰면 앱 이벤트와 한 사람으로 이어집니다.

import type { Outbound } from "./delete-account.contract.ts";
import type { StoreEvent } from "./revenuecat-webhook.contract.ts";

/** 앱과 같은 PostHog 프로젝트 주소입니다(앱 `analytics-config.ts`의 `postHogHost`와 같은 값). */
export const postHogCaptureUrl = "https://us.i.posthog.com/i/v0/e/";

// RevenueCat 종류 → 이벤트 이름. 엽전 팩(NON_RENEWING_PURCHASE)은 앱이 결제 성공 자리에서 이미 보내므로 넣지 않습니다.
const nameByType: Readonly<Record<string, string>> = {
  INITIAL_PURCHASE: "subscription_started",
  RENEWAL: "subscription_renewed",
  UNCANCELLATION: "subscription_uncancelled",
  CANCELLATION: "subscription_cancelled",
  BILLING_ISSUE: "subscription_billing_issue",
  EXPIRATION: "subscription_expired",
  PRODUCT_CHANGE: "subscription_product_changed",
};

// DB가 실제로 구독 상태를 바꾼 결과만 보냅니다. `stale`(늦게 온 옛 이벤트) · `unknown_*`까지 보내면 같은 구독이 두 번 시작한 것처럼 셉니다.
const appliedOutcomes: ReadonlySet<string> = new Set([
  "activated",
  "uncancelled",
  "cancelled",
  "revoked",
  "billing_issue",
  "expired",
  "product_change_recorded",
]);

export type StoreAnalyticsEvent = {
  readonly event: string;
  readonly distinctId: string;
  readonly timestamp: string | null;
  readonly properties: Readonly<Record<string, string>>;
};

/** 보낼 이벤트입니다. 보낼 것이 아니면 null — 던지지 않습니다. 속성은 문자열만(앱 분석 계약과 같음), 개인정보는 싣지 않습니다. */
export function storeAnalyticsEvent(
  event: StoreEvent,
  outcome: string,
  userId: string | null,
): StoreAnalyticsEvent | null {
  if (userId === null || !appliedOutcomes.has(outcome)) return null;
  const name = event.action === "refund" ? "subscription_refunded" : nameByType[event.type];
  if (name === undefined) return null;
  const properties: Record<string, string> = {
    source: "revenuecat",
    revenuecatType: event.type,
    environment: event.environment,
  };
  if (event.productId !== null) properties["productId"] = event.productId;
  if (event.newProductId !== null) properties["newProductId"] = event.newProductId;
  if (event.store !== null) properties["store"] = event.store;
  if (event.periodType !== null) properties["periodType"] = event.periodType;
  return { event: name, distinctId: userId, timestamp: event.eventAt, properties };
}

/** PostHog capture 요청 하나를 보냅니다. 성공 여부만 돌려주고 던지지 않습니다. */
export async function captureStoreEvent(
  outbound: Outbound,
  apiKey: string,
  analytics: StoreAnalyticsEvent,
): Promise<boolean> {
  try {
    const response = await outbound({
      url: postHogCaptureUrl,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        event: analytics.event,
        distinct_id: analytics.distinctId,
        properties: analytics.properties,
        ...(analytics.timestamp === null ? {} : { timestamp: analytics.timestamp }),
      }),
    });
    return response.status >= 200 && response.status < 300;
  } catch {
    return false;
  }
}
