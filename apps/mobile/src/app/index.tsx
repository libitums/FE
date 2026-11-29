import { GlobalPropsProvider, root } from "@lynx-js/react";

// 토큰 CSS는 진입점에서 한 번만 불러옵니다. `:root`에 커스텀 프로퍼티가 올라가야
// 모든 화면의 `var(--libitum-*)`가 값을 얻습니다(ADR-0014 D1).
import "@libitums/design-tokens/css/variables.css";
import "@libitums/design-tokens/css/typography.css";

// 로그인·코드 검증이 소비하는 `TextField`의 CSS 진입점입니다. subpath 하나만
// 부릅니다 — aggregate `@libitums/ui-lynx/styles.css`는 소비하지 않는 컴포넌트
// 열여섯의 CSS까지 번들에 들입니다.
import "@libitums/ui-lynx/text-field/styles.css";
import "@libitums/ui-lynx/compact-numeric-input/styles.css";
import "@libitums/ui-lynx/option-selector/styles.css";
// 온보딩이 소비하는 AnswerLabel · BottomSheet · Button · Card · ChatBubble · Fog ·
// PageIndicator · RoundButton · StatusIndicator의 CSS 진입점입니다. 같은 이유로
// subpath만 부릅니다.
import "@libitums/ui-lynx/answer-label/styles.css";
import "@libitums/ui-lynx/avatar/styles.css";
// 바텀 네비게이션은 셸이 항상 세우므로 여기서 함께 부릅니다.
import "@libitums/ui-lynx/bottom-navigator/styles.css";
import "@libitums/ui-lynx/bottom-sheet/styles.css";
import "@libitums/ui-lynx/button/styles.css";
import "@libitums/ui-lynx/card/styles.css";
import "@libitums/ui-lynx/chat-bubble/styles.css";
// 롤플레이의 플러스 안내 · 서사 표지의 건너뛰기 확인 · 학습 껍데기의 나가기 확인이
// 소비하는 Dialog와, Dialog가 깔고 서는 Overlay입니다. Overlay가 빠지면 딤도 겹침도
// 없이 화면 흐름에 박힙니다(기기에서 그렇게 보였습니다).
import "@libitums/ui-lynx/dialog/styles.css";
import "@libitums/ui-lynx/episode-header/styles.css";
import "@libitums/ui-lynx/fog/styles.css";
import "@libitums/ui-lynx/learning-unit/styles.css";
import "@libitums/ui-lynx/overlay/styles.css";
import "@libitums/ui-lynx/page-indicator.css";
import "@libitums/ui-lynx/round-button/styles.css";
// 설정 화면의 항목이 소비합니다.
import "@libitums/ui-lynx/settings-cell/styles.css";
// 맵의 레슨이 아닌 단위(표지 · 메신저 · 전화 · 비주얼 노벨 · 문화 · 최종 테스트)가 소비합니다.
import "@libitums/ui-lynx/special-unit/styles.css";
import "@libitums/ui-lynx/status-indicator/styles.css";
import "@libitums/ui-lynx/visual-novel-dialog/styles.css";

import { noAnalyticsSession } from "../lib/analytics-events";
import { productEventSinks } from "../lib/airbridge-events-module";
import { productAnalyticsSession } from "../lib/posthog-client";
import { noteFirstOpen } from "../lib/first-open";
import { isTesterAccessActive } from "../lib/tester-access";
import { withoutTesterEvents, withoutTesterIdentify } from "../lib/tester-tracking";
import { companionRemote } from "../lib/companion-api";
import { App } from "./App";
import { setMessengerChatRemote } from "./messenger-chat-wiring";
import { setEarlyAccessRemote } from "./suggested-friends-wiring";

// 메신저 서버 모드(ADR-0137) — 로그인한 시험 계정의 대화는 컴패니언 서버로. 테스트는 이 진입점을 지나지 않아 가짜 출처입니다.
// 엽전 먼저 만나기(ADR-0162 D5) — 같은 서버 포트의 RPC 둘. 포트는 처음 쓸 때(배경 스레드) 만듭니다.
// 메신저는 background에서만 돕니다 — 메인 스레드는 첫 프레임만 그려 결선을 쓰지 않습니다(ADR-0149 「줄인 기록」 2).
if (__BACKGROUND__) {
  setMessengerChatRemote(companionRemote);
  setEarlyAccessRemote(companionRemote);
}
// 기기 첫 실행일을 한 번 적습니다(ADR-0029 「D3 목적 구분」의 `daysSinceFirstOpen`). 저장소는 배경 스레드에서만 만집니다.
if (__BACKGROUND__) noteFirstOpen();

// 메인 스레드에서는 SDK 모듈이 번들에서 빠집니다(ADR-0029). 두 스레드의 첫 렌더가
// 다른 sink를 받지만 sink는 이벤트 핸들러(background)에서만 불리므로 그려지는 것은 같습니다.
const analytics = __BACKGROUND__ ? productAnalyticsSession() : noAnalyticsSession;
// Airbridge tracker는 background 전용 모듈에서만 풉니다. PostHog 키가 없어도 Airbridge는 동작합니다
// (docs/adr/0063-airbridge-events.md D8 · D9). 첫 경험 마일스톤도 이 조립이 Airbridge 합성 바깥에서 만듭니다(같은 ADR 2026-11-24).
// 시험 계정은 PostHog · Airbridge 둘 다 보내지 않습니다 — 가장 바깥에서 거릅니다(ADR-0085 D4).
const sinks = withoutTesterEvents(
  __BACKGROUND__ ? productEventSinks(analytics.sinks) : analytics.sinks,
  isTesterAccessActive,
);
const analyticsUser = withoutTesterIdentify(analytics.user, isTesterAccessActive);

// `GlobalPropsProvider`가 있어야 호스트가 뒤늦게 넘기는 safe area 값에
// `useGlobalProps`가 다시 그립니다(lib/safe-area.ts).
root.render(
  <GlobalPropsProvider>
    <App
      notificationEventSink={sinks.notificationEventSink}
      settingsEventSink={sinks.settingsEventSink}
      entryEventSink={sinks.entryEventSink}
      episodeIntroEventSink={sinks.episodeIntroEventSink}
      analyticsUser={analyticsUser}
    />
  </GlobalPropsProvider>,
);

if (import.meta.webpackHot) {
  import.meta.webpackHot.accept();
}
