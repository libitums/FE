import "background-only";

// PostHog 어댑터 — background 스레드 전용(SDK 값 import는 PostHogCore 하나뿐). 계약: spec §3.
import { PostHogCore } from "@posthog/core";
import type { PostHogFetchOptions, PostHogFetchResponse } from "@posthog/core";

import type {
  AnalyticsCaptureClient,
  AnalyticsConfig,
  AnalyticsQueueRetryDelaysMs,
  AnalyticsQueueStorageKey,
  AnalyticsTransport,
  CreateAnalyticsSession,
  PostHogClientOptions,
  ProductAnalyticsSession,
  ResolveAnalyticsTransport,
} from "./analytics.contract";
import { analyticsConfig } from "./analytics-config";
import { getItem, removeItem, setItem } from "./storage";
import { analyticsEventSinksFrom, noAnalyticsSession } from "./analytics-events";
import { personOnceFor } from "./companion-events";
import { readNetworkProperties } from "./network-status";
import { readAppVersionProperties } from "./app-version-properties";
import { loadUiLanguage } from "./ui-language";

export const postHogCoreVersion = "1.55.2" as const;

export const analyticsLibraryId = "libitums-lynx" as const;

export const postHogClientOptions: PostHogClientOptions = {
  host: "https://us.i.posthog.com",
  flushAt: 1,
  flushInterval: 10000,
  fetchRetryCount: 3,
  fetchRetryDelay: 3000,
  requestTimeout: 10000,
  preloadFeatureFlags: false,
  disableRemoteFeatureFlags: true,
  sendFeatureFlagEvent: false,
  disableSurveys: true,
  disableCompression: true,
  disableGeoip: false,
  personProfiles: "identified_only",
  defaultOptIn: true,
  maxQueueSize: 200,
};

export const analyticsQueueStorageKey: AnalyticsQueueStorageKey = "analytics.queue";

export const analyticsQueueRetryDelaysMs: AnalyticsQueueRetryDelaysMs = [
  15_000, 30_000, 60_000, 120_000, 300_000,
];

// Lynx `fetch`는 연결 실패를 거부하지 않고 이 status의 응답으로 돌려준다(iOS 시뮬레이터 관찰
// 2026-09-29: 닫힌 포트 → 499). 그대로 넘기면 SDK가 HTTP 오류로 보고 이벤트를 버리므로, 거부로
// 바꿔 네트워크 실패(대기열에 남기고 재시도)로 다룬다. PostHog 서버는 이 둘을 돌려주지 않는다.
const lynxNetworkFailureStatuses: readonly number[] = [0, 499];

// SDK가 보내지 못한 이벤트를 담는 영속 속성 이름입니다(`PostHogPersistedProperty.Queue`).
// 값 import는 `PostHogCore` 하나뿐이라는 규칙 때문에 열거형 대신 문자열로 적습니다.
const sdkQueueProperty = "queue";

export class LynxPostHogClient extends PostHogCore {
  private readonly transport: AnalyticsTransport;
  // 익명 ID · 세션 같은 영속 속성은 메모리에만 둡니다(실행마다 새 ID). 저장소로 나가는 것은
  // 보내지 못한 이벤트 대기열 하나뿐입니다(ADR-0029).
  private readonly persisted = new Map<string, unknown>();
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private retryAttempt = 0;

  constructor(config: AnalyticsConfig, transport: AnalyticsTransport) {
    super(config.projectKey, { ...postHogClientOptions, host: config.host });
    this.transport = transport;
    // 프로젝트가 하나라 개발 · 운영을 이 속성으로 가릅니다(ADR-0029 D13). 되살린 대기열의
    // 이벤트는 만들어질 때의 값을 그대로 갖습니다.
    this.register({ environment: config.environment });
    this.on("error", () => this.scheduleRetry());
    this.on("flush", () => {
      this.retryAttempt = 0;
    });
    this.restoreQueue();
  }

  // 지난 실행이 남긴 대기열을 메모리로 올리고 곧바로 보냅니다. 깨진 값은 버립니다.
  private restoreQueue(): void {
    const saved = getItem(analyticsQueueStorageKey);
    if (saved === null) {
      return;
    }
    let queue: unknown;
    try {
      queue = JSON.parse(saved);
    } catch {
      queue = null;
    }
    if (!Array.isArray(queue) || queue.length === 0) {
      removeItem(analyticsQueueStorageKey);
      return;
    }
    this.persisted.set(sdkQueueProperty, queue);
    this.flush().catch(() => undefined);
  }

  // 네트워크 오류로 대기열이 남으면 간격 표대로 스스로 다시 보냅니다. 표를 다 쓰면 멈춥니다 —
  // 남은 대기열은 다음 이벤트나 다음 실행이 보냅니다. 그 밖 오류는 SDK가 대기열을 이미 비웠습니다.
  private scheduleRetry(): void {
    const queue = this.persisted.get(sdkQueueProperty);
    if (this.retryTimer !== undefined || !Array.isArray(queue) || queue.length === 0) {
      return;
    }
    const delay = analyticsQueueRetryDelaysMs[this.retryAttempt];
    if (delay === undefined) {
      return;
    }
    this.retryAttempt += 1;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      this.flush().catch(() => undefined);
    }, delay);
  }

  fetch(url: string, options: PostHogFetchOptions): Promise<PostHogFetchResponse> {
    if (typeof options.body !== "string") {
      return Promise.reject(new Error("PostHog request body must be a string"));
    }
    try {
      return this.transport(url, {
        method: options.method,
        headers: options.headers,
        body: options.body,
      })
        .then((response) => {
          if (lynxNetworkFailureStatuses.includes(response.status)) {
            throw new Error(`Lynx fetch network failure (status ${String(response.status)})`);
          }
          return response;
        })
        .then((response) => ({
          status: response.status,
          text: () => response.text(),
          json: () => response.json(),
        }));
    } catch (error) {
      return Promise.reject(error);
    }
  }

  getLibraryId(): string {
    return analyticsLibraryId;
  }

  getLibraryVersion(): string {
    return postHogCoreVersion;
  }

  getCustomUserAgent(): string | void {
    return undefined;
  }

  getPersistedProperty<T>(key: string): T | undefined {
    return this.persisted.get(key) as T | undefined;
  }

  setPersistedProperty<T>(key: string, value: T | null): void {
    if (value === null) {
      this.persisted.delete(key);
    } else {
      this.persisted.set(key, value);
    }
    if (key === sdkQueueProperty) {
      this.saveQueue(value);
    }
  }

  /** 재시도 타이머를 풀고 메모리 · 저장소 대기열을 비웁니다. */
  discardQueue(): void {
    if (this.retryTimer !== undefined) {
      clearTimeout(this.retryTimer);
      this.retryTimer = undefined;
    }
    this.retryAttempt = 0;
    this.setPersistedProperty(sdkQueueProperty, null);
  }

  private saveQueue(queue: unknown): void {
    try {
      if (Array.isArray(queue) && queue.length > 0) {
        setItem(analyticsQueueStorageKey, JSON.stringify(queue));
      } else {
        removeItem(analyticsQueueStorageKey);
      }
    } catch {
      // 저장 실패는 메모리 대기열만 남깁니다.
    }
  }
}

// globalThis.fetch → lynx.fetch → null. signal은 넘기지 않습니다.
//
// `lynx`는 **맨 식별자**로 읽습니다(PR #149의 로그인 전송 해석과 같은 방식). Lynx는 `lynx`를 카드 모듈 범위에
// 주입할 뿐 `globalThis`에 두지 않아, `globalThis.lynx`로 읽으면 기기에서 늘 없음이 됩니다 —
// iOS 시뮬레이터 관찰(2026-09-29): `globalThis.fetch` · `globalThis.lynx` 둘 다 undefined,
// 맨 `lynx.fetch`는 function.
export const resolveAnalyticsTransport: ResolveAnalyticsTransport = () => {
  const globalFetch = (globalThis as unknown as { fetch?: AnalyticsTransport }).fetch;
  if (typeof globalFetch === "function") {
    return (url, init) => globalFetch.call(globalThis, url, init);
  }
  if (typeof lynx !== "undefined" && typeof lynx.fetch === "function") {
    const lynxFetch = lynx.fetch.bind(lynx) as unknown as AnalyticsTransport;
    return (url, init) => lynxFetch(url, init);
  }
  return null;
};

export const createAnalyticsSession: CreateAnalyticsSession = (config, transport) => {
  if (config === null || transport === null) {
    return noAnalyticsSession;
  }
  const client = new LynxPostHogClient(config, transport);
  // 이벤트마다 그때의 앱 버전 셋(ADR-0110 D1)과 연결 종류(ADR-0096 D2)를 싣습니다. capture마다 펼치는 것이 정본이고
  // (`register`는 비동기라 첫 이벤트를 보장하지 않습니다), 버전 셋은 등록 속성으로도 걸어 SDK가 스스로 만드는
  // `$identify` · `$set` 이벤트에도 실리게 합니다(실행 중 바뀌지 않는 값입니다). 자동 속성이 앞, 이벤트 필드가
  // 뒤입니다 — 이벤트 필드가 이깁니다(`app_update_required_shown`의 `platform`).
  client.register(readAppVersionProperties());
  // 식별은 같은 셋을 사람 속성으로 보냅니다(ADR-0110 D2) — 세션을 저장할 때마다 불리므로 앱 업데이트 뒤 첫 온라인
  // 실행에서 재로그인 없이 갱신됩니다. 마지막 값이 이깁니다. 모르는 값(`unknown`)은 보내지 않습니다 — 버전을 모르는
  // 호스트(Explorer · 개발 호스트)의 로그인이 실제 값을 덮어쓰지 않게. 사람 속성의 `appBuild`는 숫자입니다 —
  // 코호트가 빌드 번호를 크기로 비교할 수 있게(이벤트 속성은 계약상 문자열).
  const identifyWithAppVersion = (distinctId: string) => {
    const version = readAppVersionProperties();
    if (version.platform === "unknown") {
      client.identify(distinctId);
      return;
    }
    // UI 언어(ADR-0223 D4)는 저장된 값을 식별 때마다 다시 씁니다 — 설정에서 바꾸면 다음 식별(세션 저장)에 반영됩니다.
    client.identify(distinctId, {
      $set: {
        platform: version.platform,
        appVersion: version.appVersion,
        appBuild: Number(version.appBuild),
        uiLanguage: loadUiLanguage(),
      },
    });
  };
  // 첫 경험 마일스톤은 첫 날 수를 사람 속성으로도 한 번 씁니다(`$set_once` — ADR-0029 「D3 목적 구분」).
  const capturing: AnalyticsCaptureClient = {
    capture: (event, properties) => {
      const once = personOnceFor(event, properties);
      client.capture(event, {
        ...readAppVersionProperties(),
        ...readNetworkProperties(),
        ...properties,
        ...(once === null ? {} : { $set_once: once }),
      });
    },
    identify: identifyWithAppVersion,
  };
  return {
    // 첫 경험 마일스톤은 진입점 조립(`productEventSinks`)이 Airbridge 합성 바깥에서 만듭니다(ADR-0063 적용 기록 2026-11-24).
    sinks: analyticsEventSinksFrom(capturing),
    user: {
      identify: (userId) => {
        try {
          identifyWithAppVersion(userId);
        } catch {
          // 식별 실패는 화면에 드러내지 않습니다.
        }
      },
      reset: (scope) => {
        try {
          // 대기열을 먼저 버려 reset 중 flush가 옛 대기열을 보내는 창을 없앱니다.
          if (scope === "identity-and-queue") {
            client.discardQueue();
          }
          client.reset();
          // reset이 등록 속성을 지우므로 D13 속성과 버전 셋을 다시 겁니다.
          client.register({ environment: config.environment, ...readAppVersionProperties() });
        } catch {
          // 되돌리기 실패는 화면에 드러내지 않습니다.
        }
      },
    },
  };
};

export const productAnalyticsSession: ProductAnalyticsSession = () =>
  createAnalyticsSession(analyticsConfig(), resolveAnalyticsTransport());
