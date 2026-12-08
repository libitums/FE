# ADR 강제 수단 색인

2026-12-08에 `pnpm adr:enforcement --write && pnpm format`으로 만든 표입니다. 손으로 고치지 않습니다. 검사로 지키지 않으므로 시간이 지나면 낡습니다 — 볼 때 다시 만드십시오.

## 읽는 법

- **세는 것은 인용입니다.** 테스트 · 검사 도구(`devtools/`) · CI 설정이 ADR 번호를 적어 둔 자리를 셉니다.
- **인용이 있다고 그 결정이 강제되는 것은 아닙니다.** 테스트가 번호를 주석에 적었을 뿐일 수 있습니다.
- **「없음」은 「찾지 못했다」입니다.** 번호를 적지 않고 강제하는 검사는 여기 잡히지 않습니다.
- 제품 코드의 주석에 있는 인용은 세지 않습니다. 강제 수단이 아닙니다.
- 같은 번호를 쓰는 ADR이 둘이면 인용이 어느 쪽 것인지 알 수 없어 둘 다에 붙이고 「번호 겹침」으로 표시합니다.

## 요약

| 구분 | ADR 수 |
|---|--:|
| 전체 | 206 |
| 테스트가 인용 | 158 |
| 검사 도구가 인용 | 55 |
| CI가 인용 | 2 |
| 없음 | 43 |

## 없음 — 테스트 · 검사 도구 · CI 어디에도 인용이 없는 ADR

| ADR | 상태 | 제목 |
|---|---|---|
| [0001](0001-repository-goal-and-scope.md) | 채택 | 저장소 목표와 첫 단계 범위 |
| [0002](0002-app-roster-and-lynx-bundle-boundary.md) | 부분 | 앱 로스터와 Lynx 번들 경계 |
| [0005](0005-runtime-and-package-manager-versions.md) | 채택 | Node·pnpm 버전 정책 |
| [0008](0008-design-tokens-and-component-primitives.md) | 대체됨 | 디자인 토큰과 컴포넌트 프리미티브 |
| [0009](0009-vcs-hygiene-ci-and-merge-gate.md) | 채택 | 형상 관리 위생 · CI · 머지 게이트 |
| [0010](0010-convention-docs-and-design-done-criteria.md) | 채택 | 규약 문서와 설계 완료 조건 |
| [0013](0013-dependencies-and-version-notation.md) | 채택 | 의존 패키지와 버전 표기 |
| [0015](0015-component-primitives-and-style-application.md) | 채택 | 컴포넌트 프리미티브와 스타일 적용 지점 |
| [0018](0018-lynx-performance-analysis-boundary.md) | 채택 | Lynx 성능 분석과 런타임 수집의 경계 |
| [0024](0024-journey-units-and-special-unit-placement.md) | 채택 | 여정은 유닛을 갖는다. 특별 유닛은 맵의 같은 세로 줄에 서는 별도 항목이고, 끝까지 닿는 것으로 완료된다 |
| [0027](0027-phone-otp-auth-supabase.md) | 채택 | 전화번호 로그인을 Supabase SMS OTP로 연다 (인증 제공자 · 설정 주입 · 세션 저장과 갱신) |
| [0030](0030-app-fonts-jost.md) | 채택 | 앱 폰트 제공: Accent의 Jost |
| [0032](0032-account-sign-out-and-deletion.md) | 제안 | 로그아웃과 계정 삭제 (서버 함수 앱 · 삭제 순서 · Apple 철회 · 뒤처리 · App 세션 재시작) |
| [0038](0038-android-minimal-host.md) | 채택 | Android 최소 호스트를 만든다 |
| [0039](0039-android-social-oauth.md) | 채택 | Android 소셜 로그인은 브라우저 OAuth로 연다 |
| [0041](0041-android-push-transport.md) | 채택 | Android 푸시 전송 계약 |
| [0042](0042-android-push-host.md) | 채택 | Android 푸시 호스트 |
| [0045](0045-android-host-audio-assets.md) | 채택 | Android 호스트의 오디오 자산 결선 · 효과음 · 서사 배경의 그림 애니메이션 자리 |
| [0046](0046-android-play-release.md) | 채택 | Android Play 출시 설정: 출시 식별자 · targetSdk 36 · 16 KB로 다시 빌드한 AAR을 저장소에 둔다 |
| [0047](0047-android-orientation-config-changes.md) | 채택 | Android 화면 방향과 구성 변경: 휴대폰은 세로로 고정하고, 선언한 구성 변경은 Activity를 다시 만들지 않고 받는다 |
| [0048](0048-android-push-token-refresh.md) | 채택 | Android FCM 토큰 갱신: 앱이 살아 있는 동안 바뀐 토큰은 호스트가 알리고 JS가 바로 다시 등록한다 |
| [0049](0049-android-launch-appearance.md) | 채택 | Android 실행 시 색과 적응형 아이콘: 시작 구간을 JS 스플래시와 같은 주황으로 잇고, 런처 아이콘은 지금 원본으로 먼저 낸다 |
| [0051](0051-android-image-url-redirect.md) | 채택 | Android 번들 안 이미지 URL의 재작성: Lynx의 미디어 fetcher(비동기)가 아니라 동기 `ImageInterceptor`에 건다 |
| [0054](0054-learning-item-guides.md) | 채택 | 학습 문항 안내: 「여기서는 누르기만 하면 된다」를 종류마다 기기에서 한 번 띄운다. 뒤 화면의 격리는 배타 포커스와 화면 루트 가림 둘이 진다 |
| [0057](0057-meta-app-events.md) | 대체됨 | 광고 측정용 앱 이벤트를 Meta SDK로 보낸다 (값이 없으면 SDK를 부르지 않는다 · 매핑은 JS 한 곳 · PostHog와 독립 · ATT 없음) |
| [0061](0061-crash-reporting-sentry.md) | 채택 | 크래시 리포팅: JS 예외는 Lynx의 오류 통로로 호스트에 모으고, Android 호스트가 Sentry로 보낸다 (호스트 모듈 없음 · 한 깔때기 · NDK 없음) |
| [0065](0065-episode-format-additions.md) | 채택 | 새 에피소드 콘텐츠 형식: `delivery-2`를 추가만 하는 확장으로 받고, 에피소드 완료는 콘텐츠의 완료 키가 정하며, 화면이 없는 유형은 건너뛴다 |
| [0067](0067-episode-format-speaking.md) | 채택 | 새 에피소드 형식 ③: 말하기 둘은 각자 새 학습형으로 서고, 인식할 수 없으면 활동 안에서 잠가 `Skip`으로 넘기며, 건너뛴 문항은 건너뜀 수에 들고 통과 분모에서 빠진다 |
| [0069](0069-returning-learner-login.md) | 채택 | 기존 회원 로그인은 언어 선택 · 여정 입장을 건너뛰고 바로 여정 맵으로 간다 (서버 기록으로 판정 · 최대 3초 대기 · 실패하면 지금 흐름) |
| [0070](0070-keyboard-dock.md) | 채택 | 자판 화면은 셸이 위만 비우고, 자판 면이 화면 아래 · 좌우 끝까지 닿는다 (셋째 셸 모드 `keyboard-dock` · 키는 안전 영역 안) |
| [0074](0074-voice-synced-typing.md) | 채택 | 카탈로그 컷의 대사 타이핑은 음성 길이에 맞춰 쓰고, 그 길이는 버킷의 음성 정보 파일 `audio/manifest.json`(`audio-manifest-1`)에서 읽는다 |
| [0076](0076-episode-roleplay.md) | 채택 | 본편 에피소드마다 롤플레이 하나 (표지 컷 → 최종 테스트 대사를 말로 · 끝낸 에피소드만 열림 · 연습이라 진행 · 티켓을 건드리지 않음) |
| [0083](0083-web-trial-and-episode-core.md) | 채택 | 랜딩 웹 체험판 `/try/`와 공유 패키지 `@libitums/episode-core`: 앱의 순수 규칙을 패키지로 떼어 랜딩이 같은 판정으로 u00을 돌린다 |
| [0084](0084-lesson-item-redesign.md) | 채택 | 학습 문항 화면을 한 규칙으로 다시 그린다: 밀도 둘 · 판정은 지시문 자리 · 글 역할 셋 · 보기는 OptionSelector `outlined-subtle` · 문화 확인은 장면과 해설 판 · 상대 아바타 그림 `counterpart_avatar` |
| [0094](0094-landing-vi-id-ms.md) | 채택 | 랜딩에 베트남어 · 인도네시아어 · 말레이어 페이지를 연다 (목업 · 체험판 · 서체 · DB locale) |
| [0131](0131-companion-schema.md) | 제안 | AI 컴패니언의 표는 `companion` 스키마에 둔다 (기존 `public` 표는 건드리지 않는다) |
| [0132](0132-companion-contract-package.md) | 제안 | 컴패니언의 앱 ↔ 서버 계약은 `packages/companion-contract` 하나에서 정의하고, Edge Function에는 생성 사본을 둔다 |
| [0133](0133-companion-public-function-access.md) | 제안 | 컴패니언 DB에는 `public.companion_*` 함수로만 닿는다 (앱용은 `authenticated`, 서버용은 `service_role`) |
| [0134](0134-companion-sse-streaming.md) | 제안 | 컴패니언 답변은 SSE 하나로 흘리고, v1은 Supabase Realtime을 쓰지 않는다 |
| [0135](0135-companion-llm-vendor-layer.md) | 제안 | 컴패니언의 LLM 호출은 자체 인터페이스 `CompanionLlm` 하나 뒤에 두고, 구현은 Anthropic 공식 SDK를 바로 쓴다 |
| [0136](0136-companion-memory-in-postgres.md) | 제안 | 컴패니언 기억은 우리 Postgres(`companion` 스키마)에 직접 만든다 — 외부 메모리 서비스 없음, 의미 검색(pgvector)은 미룸 |
| [0142](0142-messenger-motion.md) | 채택 | 메신저 대화방 움직임 1순위 |
| [0154](0154-messenger-open-to-members.md) | 채택 | 메신저를 로그인한 일반 회원 모두에게 연다 |

## 전체

| ADR | 상태 | 강제 수단 | 제목 |
|---|---|---|---|
| [0001](0001-repository-goal-and-scope.md) | 채택 | 없음 | 저장소 목표와 첫 단계 범위 |
| [0002](0002-app-roster-and-lynx-bundle-boundary.md) | 부분 | 없음 | 앱 로스터와 Lynx 번들 경계 |
| [0003](0003-workspace-and-directory-structure.md) | 채택 | 테스트 1 | 워크스페이스 구성과 디렉터리 구조 |
| [0004](0004-package-boundaries-and-dependency-direction.md) | 채택 | 검사 도구 2 | package 경계·책임과 의존 방향 |
| [0005](0005-runtime-and-package-manager-versions.md) | 채택 | 없음 | Node·pnpm 버전 정책 |
| [0006](0006-command-interface-and-test-layers.md) | 채택 | 테스트 62 | 명령 인터페이스와 테스트 계층 |
| [0007](0007-app-internals-state-routing-data-errors.md) | 채택 | 테스트 4 | 앱 내부: 상태 관리 · 라우팅 · 데이터 페칭 · 에러 경계 |
| [0008](0008-design-tokens-and-component-primitives.md) | 대체됨 | 없음 | 디자인 토큰과 컴포넌트 프리미티브 |
| [0009](0009-vcs-hygiene-ci-and-merge-gate.md) | 채택 | 없음 | 형상 관리 위생 · CI · 머지 게이트 |
| [0010](0010-convention-docs-and-design-done-criteria.md) | 채택 | 없음 | 규약 문서와 설계 완료 조건 |
| [0011](0011-design-system-consumption.md) | 대체됨 | 검사 도구 1 | 디자인 시스템 소비 경계 |
| [0012](0012-native-host-app-minimal.md) | 채택 | 테스트 1 | 자체 호스트 앱을 첫 단계에 만든다 (최소 범위) |
| [0013](0013-dependencies-and-version-notation.md) | 채택 | 없음 | 의존 패키지와 버전 표기 |
| [0014](0014-design-system-consumption-verified.md) | 채택 | 테스트 2 | 디자인 시스템 소비 (호스트 확인 후) |
| [0015](0015-component-primitives-and-style-application.md) | 채택 | 없음 | 컴포넌트 프리미티브와 스타일 적용 지점 |
| [0016](0016-assistive-technology-semantics.md) | 채택 | 테스트 21 | 보조기술 시맨틱: 무엇으로 이름·역할·상태를 싣나 |
| [0017](0017-host-native-capabilities-and-audio.md) | 채택 | 테스트 4 | 호스트가 여는 네이티브 능력을 개수가 아니라 조건으로 막는다 (오디오 재생) |
| [0018](0018-lynx-performance-analysis-boundary.md) | 채택 | 없음 | Lynx 성능 분석과 런타임 수집의 경계 |
| [0019](0019-lynx-ios-performance-collection.md) | 채택 | 테스트 4 | Lynx iOS 성능 수집 연결 |
| [0020](0020-dynamic-type-font-scale.md) | 채택 | 테스트 1 | Dynamic Type을 코어 배율 하나로 받는다 (요소별 opt-in을 쓰지 않는다) |
| [0021](0021-performance-report-ci-automation.md) | 채택 | 테스트 1 · CI 1 | 성능 보고서 CI와 iOS smoke 자동화 |
| [0022](0022-scroll-regions-and-fixed-affordances.md) | 채택 | 테스트 7 | 모든 화면의 내용 영역은 스크롤 영역이다 (나가는 수단과 나아가는 수단은 고정이다) |
| [0023](0023-scale-mismatch-in-flex-boxes.md) | 채택 | 테스트 1 | 한 flex 상자에 배율을 받는 자식과 안 받는 자식이 섞이면 축을 보고 선언을 고른다 |
| [0024](0024-journey-units-and-special-unit-placement.md) | 채택 | 없음 | 여정은 유닛을 갖는다. 특별 유닛은 맵의 같은 세로 줄에 서는 별도 항목이고, 끝까지 닿는 것으로 완료된다 |
| [0025](0025-duru-service-display-name.md) | 채택 | 테스트 1 (번호 겹침) | Duru 서비스 표시명 |
| [0025](0025-ui-lynx-package-and-storybook-catalog.md) | 채택 | 테스트 1 (번호 겹침) | UI Lynx 패키지와 Storybook Lynx 카탈로그 |
| [0026](0026-permission-entry-conditions-and-denial-handling.md) | 채택 | 테스트 3 | 권한을 개별 허용이 아니라 입장 조건으로 연다 (거부 처리와 외부 이동의 경계) |
| [0027](0027-phone-otp-auth-supabase.md) | 채택 | 없음 | 전화번호 로그인을 Supabase SMS OTP로 연다 (인증 제공자 · 설정 주입 · 세션 저장과 갱신) |
| [0028](0028-social-oauth-web-authentication.md) | 제안 | 테스트 2 | 소셜 로그인 셋을 Supabase로 연다 (Google · Facebook은 OAuth(PKCE) 웹 인증 창 · Apple은 네이티브 Sign in with Apple · 난수와 해시의 자리 · 콜백 스킴 · 임시 토큰의 폐기) |
| [0029](0029-product-analytics-posthog.md) | 제안 | 테스트 11 | 제품 이벤트를 PostHog로 보낸다 (Lynx 어댑터 · background 전용 경계 · 메모리 익명 ID · 번들 별칭) |
| [0030](0030-app-fonts-jost.md) | 채택 | 없음 | 앱 폰트 제공: Accent의 Jost |
| [0031](0031-ui-language-catalog.md) | 제안 | 테스트 2 | UI 언어와 문구표 (구조 · 영어 대체 · 저장 · 전달 · 회귀 방지) |
| [0032](0032-account-sign-out-and-deletion.md) | 제안 | 없음 | 로그아웃과 계정 삭제 (서버 함수 앱 · 삭제 순서 · Apple 철회 · 뒤처리 · App 세션 재시작) |
| [0033](0033-legal-documents-in-app-browser.md) | 채택 | 테스트 2 | 법률 문서(개인정보 처리방침 · 이용약관)를 앱 안 브라우저로 연다 |
| [0034](0034-server-push-notifications.md) | 제안 | 테스트 2 · 검사 도구 2 | 서버 푸시 알림 (기기 등록 · 다시 돌아오기 · 운영 공지 · 누르면 정해진 목적지) |
| [0035](0035-learning-progress-and-streak-on-server.md) | 제안 | 테스트 11 | 학습 진행 · 연속 학습 · 트로피를 서버에 둔다 |
| [0036](0036-user-feedback-survey-and-app-review.md) | 제안 | 테스트 4 | 사용자 피드백: 설정의 보내기 · 에피소드 끝 설문 · 앱스토어 평점 요청 |
| [0037](0037-ios-e2e-maestro.md) | 제안 | 테스트 1 | iOS e2e 자동화: Maestro |
| [0038](0038-android-minimal-host.md) | 채택 | 없음 | Android 최소 호스트를 만든다 |
| [0039](0039-android-social-oauth.md) | 채택 | 없음 | Android 소셜 로그인은 브라우저 OAuth로 연다 |
| [0040](0040-android-e2e-maestro.md) | 채택 | 테스트 1 | Android 최소 호스트와 소셜 OAuth E2E: Maestro |
| [0041](0041-android-push-transport.md) | 채택 | 없음 | Android 푸시 전송 계약 |
| [0042](0042-android-push-host.md) | 채택 | 없음 | Android 푸시 호스트 |
| [0043](0043-android-system-back.md) | 채택 | 테스트 2 (번호 겹침) | Android 시스템 뒤로가기 |
| [0043](0043-landing-static-site.md) | 제안 | 테스트 2 (번호 겹침) | 랜딩 페이지: Astro 정적 사이트 `apps/landing` |
| [0044](0044-android-tappable-inset.md) | 채택 | 테스트 7 | Android 3버튼 내비게이션과 하단 탭 바: 터치를 가로채는 아래 높이 |
| [0045](0045-android-host-audio-assets.md) | 채택 | 없음 | Android 호스트의 오디오 자산 결선 · 효과음 · 서사 배경의 그림 애니메이션 자리 |
| [0046](0046-android-play-release.md) | 채택 | 없음 | Android Play 출시 설정: 출시 식별자 · targetSdk 36 · 16 KB로 다시 빌드한 AAR을 저장소에 둔다 |
| [0047](0047-android-orientation-config-changes.md) | 채택 | 없음 | Android 화면 방향과 구성 변경: 휴대폰은 세로로 고정하고, 선언한 구성 변경은 Activity를 다시 만들지 않고 받는다 |
| [0048](0048-android-push-token-refresh.md) | 채택 | 없음 | Android FCM 토큰 갱신: 앱이 살아 있는 동안 바뀐 토큰은 호스트가 알리고 JS가 바로 다시 등록한다 |
| [0049](0049-android-launch-appearance.md) | 채택 | 없음 | Android 실행 시 색과 적응형 아이콘: 시작 구간을 JS 스플래시와 같은 주황으로 잇고, 런처 아이콘은 지금 원본으로 먼저 낸다 |
| [0050](0050-android-status-bar-icons.md) | 채택 | 검사 도구 1 | Android 상태바 아이콘 명암: 화면이 표지를 달고, 호스트가 Lynx 화면 갱신 콜백 안에서 트리를 읽어 맞춘다 |
| [0051](0051-android-image-url-redirect.md) | 채택 | 없음 | Android 번들 안 이미지 URL의 재작성: Lynx의 미디어 fetcher(비동기)가 아니라 동기 `ImageInterceptor`에 건다 |
| [0052](0052-android-release-shrinking.md) | 채택 | 테스트 1 | Android 출시 빌드의 코드 축소: release를 R8로 축소 · 난독화하고, ABI는 4개를 그대로 싣는다 |
| [0053](0053-motion-policy.md) | 채택 | 테스트 3 · 검사 도구 1 | 모션 정책: 토큰만 쓰고, reduced는 호스트에서 Context로 흐르며, 등장만 있는 전환과 한 번뿐인 보상을 둔다 |
| [0054](0054-learning-item-guides.md) | 채택 | 없음 | 학습 문항 안내: 「여기서는 누르기만 하면 된다」를 종류마다 기기에서 한 번 띄운다. 뒤 화면의 격리는 배타 포커스와 화면 루트 가림 둘이 진다 |
| [0055](0055-scroll-bars-off.md) | 채택 | 테스트 2 | 모든 스크롤 영역에서 스크롤 바를 끈다: `scroll-bar-enable={false}`를 글자 그대로 적고 정적 검사가 지킨다. 피드백 · 학습(답하기 전) 화면에는 아래 흐림을 세운다 |
| [0056](0056-episode-content-delivery.md) | 채택 | 테스트 1 | 에피소드 콘텐츠 전달: 초반은 번들에 싣고 이후는 서버 매니페스트로 받아 기기에 남기며, 검증을 못 넘은 에피소드는 그것만 잠근다 |
| [0057](0057-meta-app-events.md) | 대체됨 | 없음 | 광고 측정용 앱 이벤트를 Meta SDK로 보낸다 (값이 없으면 SDK를 부르지 않는다 · 매핑은 JS 한 곳 · PostHog와 독립 · ATT 없음) |
| [0058](0058-catalog-learning-session.md) | 채택 | 테스트 12 · 검사 도구 1 | 카탈로그 학습 세션: 콘텐츠 문항을 기존 학습 화면에 데이터로 넘기고, 타자 입력 · 최종 테스트 · 통과 뒤 컷을 붙인다 |
| [0059](0059-learner-profile.md) | 채택 | 테스트 13 | 학습자 프로필: 이름과 나라를 계정에 두고, 레슨 문장의 `{이름}` · `{나라}`를 채운다 |
| [0060](0060-episode-voice-remote-audio.md) | 채택 | 테스트 1 | 에피소드 음성: 공개 버킷의 `audio/<id>.m4a`를 재생 모듈이 https로 받고, 카탈로그 컷 · 최종 테스트가 자동으로 들려준다 |
| [0061](0061-crash-reporting-sentry.md) | 채택 | 없음 | 크래시 리포팅: JS 예외는 Lynx의 오류 통로로 호스트에 모으고, Android 호스트가 Sentry로 보낸다 (호스트 모듈 없음 · 한 깔때기 · NDK 없음) |
| [0062](0062-progress-cache-first.md) | 채택 | 테스트 1 | 학습 진행을 기기 저장본으로 먼저 보여 주고, 불러오는 동안은 맵이 「확인 중」을 말한다 |
| [0063](0063-airbridge-events.md) | 제안 | 테스트 8 | 광고 측정 전송을 Meta SDK에서 Airbridge(MMP) SDK로 바꾼다 (iOS는 restricted 변형 · 값이 없으면 `initializeSDK`를 부르지 않는다 · 매핑은 JS 한 곳 · PostHog와 독립 · ATT 없음) |
| [0064](0064-stat-motion.md) | 채택 | 테스트 7 · 검사 도구 1 | 트로피 · 스트릭이 활동으로 오른 순간 움직이고, 학습 완료는 폭죽으로 축하한다 |
| [0065](0065-episode-format-additions.md) | 채택 | 없음 | 새 에피소드 콘텐츠 형식: `delivery-2`를 추가만 하는 확장으로 받고, 에피소드 완료는 콘텐츠의 완료 키가 정하며, 화면이 없는 유형은 건너뛴다 |
| [0066](0066-episode-format-screens.md) | 채택 | 테스트 1 | 새 에피소드 형식 ②: 문화 카드 · 음절 조립은 새 학습형으로, 문화 확인은 단어 선택을 넓혀 싣고, 문화 단계는 콘텐츠로 가려 맵에 `Culture` 노드로 세운다 |
| [0067](0067-episode-format-speaking.md) | 채택 | 없음 | 새 에피소드 형식 ③: 말하기 둘은 각자 새 학습형으로 서고, 인식할 수 없으면 활동 안에서 잠가 `Skip`으로 넘기며, 건너뛴 문항은 건너뜀 수에 들고 통과 분모에서 빠진다 |
| [0068](0068-special-unit-map-marker.md) | 채택 | 테스트 2 | 맵의 레슨이 아닌 단위는 새 `SpecialUnit` 배지로 선다: 둥근 사각 면 · 오른쪽 아래 두께 · 오각 별 하나 · 두 줄 라벨, 상태는 색으로만 보인다 |
| [0069](0069-returning-learner-login.md) | 채택 | 없음 | 기존 회원 로그인은 언어 선택 · 여정 입장을 건너뛰고 바로 여정 맵으로 간다 (서버 기록으로 판정 · 최대 3초 대기 · 실패하면 지금 흐름) |
| [0070](0070-keyboard-dock.md) | 채택 | 없음 | 자판 화면은 셸이 위만 비우고, 자판 면이 화면 아래 · 좌우 끝까지 닿는다 (셋째 셸 모드 `keyboard-dock` · 키는 안전 영역 안) |
| [0071](0071-episode-background-download.md) | 채택 | 테스트 4 | 새 에피소드를 연결될 때마다 하나씩 받아 두고, 그림 · 음성까지 갖춘 뒤에 연다 (호스트 `ContentFileModule` · 신호 `contentSyncOpportunity`) |
| [0072](0072-culture-card-flip.md) | 채택 | 테스트 1 · 검사 도구 1 | 문화 카드는 카드 덱 위 앞 · 뒤 두 면이고, 앞면의 버튼은 뒤집기이며, 그림은 콘텐츠 그림 포트로 풀어 앞면을 채운다 (G2) |
| [0073](0073-new-word-cards.md) | 채택 | 테스트 7 | 단어 카드는 레슨 카운터에 세지 않고, 카드 구간에는 가벼운 헤더가 선다 (카드 본문 정리 · `Got it` 하나 · 학습 지시문 heading-m) |
| [0074](0074-voice-synced-typing.md) | 채택 | 없음 | 카탈로그 컷의 대사 타이핑은 음성 길이에 맞춰 쓰고, 그 길이는 버킷의 음성 정보 파일 `audio/manifest.json`(`audio-manifest-1`)에서 읽는다 |
| [0075](0075-learning-tickets.md) | 채택 | 테스트 3 · 검사 도구 2 | 새 레슨은 학습 티켓 한 장을 쓴다 (최대 3장 · 1시간에 1장 충전 · 단조 원장 · 진행 스냅숏에 싣기 · 머리 칩 모달 · 티켓 없음 대화상자 · 하루 1장 무료) |
| [0076](0076-episode-roleplay.md) | 채택 | 없음 | 본편 에피소드마다 롤플레이 하나 (표지 컷 → 최종 테스트 대사를 말로 · 끝낸 에피소드만 열림 · 연습이라 진행 · 티켓을 건드리지 않음) |
| [0077](0077-journey-map-sheet-entrance-motion.md) | 채택 | 테스트 1 · 검사 도구 1 | 여정 맵 유닛 탭: 띠 · 말풍선은 스크롤이 멈춘 뒤 등장하고, 누른 유닛이 튀며 진행 값이 차오른다 |
| [0078](0078-episode-update-on-splash.md) | 채택 | 테스트 3 | 에피소드 갱신: 바뀐 에피소드는 다 받은 뒤 다음 시작에 바꾸고, 스플래시는 로고 끝 뒤 최대 3초 게이지로 기다린다 |
| [0079](0079-ios-tracking-authorization.md) | 채택 | 테스트 4 | iOS 추적 허용(ATT)을 연다: Airbridge 일반판 SDK, 가입을 마친 뒤 여정 맵에 들어설 때 한 번 묻는다 |
| [0080](0080-airbridge-deeplink.md) | 채택 | 테스트 4 | Airbridge 딥링크 · 지연 딥링크: `duru://<탭>`을 앱 구간에 들어선 뒤 그 탭으로 연다 |
| [0081](0081-tutorial-as-catalog-episode.md) | 채택 | 테스트 2 | 튜토리얼은 카탈로그 에피소드 `u00-tutorial`이다: 앱에 내장하고 `Episode 0`으로 세우며, 옛 튜토리얼과 메신저 · 전화 · 비주얼 노벨을 같은 변경에서 지운다 |
| [0082](0082-item-audio-and-slow-playback.md) | 채택 | 테스트 3 | 학습 문항의 음성을 잇고, 듣기 문항에 「천천히」(0.85배 · 음높이 유지)를 둔다: 재생 모듈의 다섯째 메서드 `playAtRate` |
| [0083](0083-web-trial-and-episode-core.md) | 채택 | 없음 | 랜딩 웹 체험판 `/try/`와 공유 패키지 `@libitums/episode-core`: 앱의 순수 규칙을 패키지로 떼어 랜딩이 같은 판정으로 u00을 돌린다 |
| [0084](0084-lesson-item-redesign.md) | 채택 | 없음 | 학습 문항 화면을 한 규칙으로 다시 그린다: 밀도 둘 · 판정은 지시문 자리 · 글 역할 셋 · 보기는 OptionSelector `outlined-subtle` · 문화 확인은 장면과 해설 판 · 상대 아바타 그림 `counterpart_avatar` |
| [0085](0085-tester-access.md) | 채택 | 테스트 6 | 시험 계정: 계정 표시 하나로 티켓을 쓰지 않고 모든 에피소드 · 롤플레이를 연다 |
| [0086](0086-app-version-and-forced-update.md) | 채택 | 테스트 11 | 설정의 앱 버전 표시 · 스토어 강제 업데이트(정책 파일 하나로 켠다) |
| [0087](0087-content-level-manifests.md) | 채택 | 테스트 5 · 검사 도구 1 | 콘텐츠 수준별 매니페스트: 새 형식은 새 앱만 받는다 |
| [0088](0088-interlude-story-unit.md) | 채택 | 테스트 12 · 검사 도구 1 | 막간(INT) 이야기 유닛: 스페셜 노드 · 무료 · 사슬 · 표지 컷 화면 |
| [0089](0089-catalog-update-notice.md) | 채택 | 검사 도구 1 | 끝낸 에피소드가 업데이트되면 지도에서 한 번 알린다 |
| [0090](0090-airbridge-user-id.md) | 채택 | 테스트 5 (번호 겹침) | Airbridge에 PostHog과 같은 사용자 ID를 건다 (세션이 바뀔 때마다 · 시험 계정은 지움 · 이메일 · 전화번호는 여전히 없음) |
| [0090](0090-landing-airbridge-web-sdk.md) | 제안 | 테스트 5 (번호 겹침) | 랜딩 Airbridge Web SDK: 검색광고 클릭 → Play 설치를 귀속한다 |
| [0091](0091-vietnamese-localization.md) | 채택 | 테스트 9 | 베트남어를 첫 번째 다른 UI 언어로 연다 (문구표 · 콘텐츠 번역표 · 강조 글꼴) |
| [0092](0092-android-app-fonts.md) | 채택 | 테스트 1 | Android에서 앱 글꼴(Jost)을 그리게 한다 |
| [0093](0093-indonesian-localization.md) | 채택 | 테스트 7 · 검사 도구 1 | 인도네시아어를 둘째 다른 UI 언어로 연다 |
| [0094](0094-landing-vi-id-ms.md) | 채택 | 없음 | 랜딩에 베트남어 · 인도네시아어 · 말레이어 페이지를 연다 (목업 · 체험판 · 서체 · DB locale) |
| [0095](0095-content-delivery-and-data-policy.md) | 채택 | 테스트 24 | 콘텐츠 받기 · 데이터 사용 정책을 고친다 |
| [0096](0096-network-type-in-analytics.md) | 채택 | 테스트 4 | 분석 이벤트에 연결 종류를 싣는다 |
| [0097](0097-landing-es-ja.md) | 채택 | 테스트 7 (번호 겹침) | 랜딩에 스페인어 · 일본어 페이지를 연다 (서체 · 번역 출처 · DB locale) |
| [0097](0097-spanish-localization.md) | 채택 | 테스트 7 (번호 겹침) | 스페인어를 셋째 다른 UI 언어로 연다 |
| [0098](0098-japanese-localization.md) | 채택 | 테스트 11 | 일본어를 넷째 다른 UI 언어로 연다 |
| [0099](0099-episode-cover-illustration.md) | 채택 | 테스트 3 · 검사 도구 1 | 여정 맵 표지 노드 뒤 에피소드 일러스트 |
| [0100](0100-map-footprints.md) | 채택 | 테스트 2 | 여정 맵 발자국: 끝낸 유닛에서 다음 유닛으로 |
| [0101](0101-map-unit-group-icons.md) | 채택 | 테스트 3 | 여정 맵 유닛의 묶음별 아이콘 · 잠김에도 아이콘 |
| [0102](0102-episode-translation-files.md) | 채택 | 테스트 11 · 검사 도구 2 | 에피소드 번역표를 언어별 파일로 나눈다 (새 수준부터) |
| [0104](0104-lesson-activity-guides.md) | 채택 | 테스트 5 | 카탈로그 레슨 화면 종류별 첫 안내 |
| [0105](0105-app-performance-baseline.md) | 채택 | 테스트 7 | 앱 성능 기준선과 기기 측정 통로 |
| [0106](0106-tab-root-map-keep-alive.md) | 채택 | 테스트 8 | 탭 루트 사이에서는 여정맵을 숨겨 둔다 (keep-alive) |
| [0107](0107-app-body-font-duru-sans.md) | 채택 | 테스트 2 | 본문 글꼴을 앱에 넣는다 (Duru Sans = Pretendard JP 서브셋, 로마자는 Duru Roman) |
| [0108](0108-choice-romanization.md) | 채택 | 테스트 4 | 한국어 보기에 로마자 줄을 세우고 설정에서 켜고 끈다: ui-lynx `OptionSelector` `romanization` · 세션 옵션 하나를 기기에 저장 |
| [0109](0109-haptic-feedback.md) | 채택 | 테스트 6 | 학습 판정 진동(햅틱) — 효과음의 그림자 |
| [0110](0110-app-version-in-analytics.md) | 채택 | 테스트 1 · 검사 도구 1 | 분석 이벤트에 앱 버전을 싣는다 · 버전별 사용자 구분 |
| [0111](0111-guest-entry-without-account.md) | 채택 | 테스트 20 | Facebook 수단을 임시로 **숨기고**(정책이 열어 두면 「사용 불가」 안내), 계정 없이 「비회원으로 계속」한다 (기기 전용 진행 · 설정에서 로그인하면 이어 올린다 — Android의 Apple은 된다) |
| [0112](0112-keyboard-touch-input.md) | 채택 | 테스트 11 | 한국어 자판: 화면 폭을 쓰는 키 · 틈 없는 터치 · 닿는 순간 입력 |
| [0113](0113-messenger-chat-ui.md) | 채택 | 테스트 4 · 검사 도구 1 | 메신저 자유 대화 UI 1단계: 탭 넷 · 공용 chat 부품 · 가짜 대화 출처 · 키보드 전환 규칙 |
| [0115](0115-unlimited-ticket-presentation.md) | 채택 | 테스트 10 · 검사 도구 2 | 무제한 티켓 표시: 주황 칩 · 결과 화면 알약 · 무제한 모달 (시험 계정만 결선) |
| [0116](0116-yeopjeon-reward.md) | 채택 | 테스트 16 · 검사 도구 1 | 학습 보상은 엽전이다 (처음 통과 10 · 받은 유닛에서 파생 · 머리 칩 · 하나씩 날아 차는 결과 화면) |
| [0117](0117-messenger-chat-turns-coins-new-friend.md) | 채택 | 테스트 7 · 검사 도구 1 | 메신저 자유 대화 1.5단계: 내 말풍선 뜻 · 고친 문장 · 새 친구 해금 시트 · 하루 무료 3통과 엽전 보내기 |
| [0124](0124-chat-stream-native-sse.md) | 채택 | 테스트 2 | 자유 대화 답은 호스트 모듈 `ChatStreamModule`이 SSE 블록 단위로 받아 전역 이벤트로 올린다 |
| [0125](0125-messenger-safety-ui.md) | 채택 | 테스트 22 | 메신저 법 · 안전 UI: 첫 대화 전 생년 시트 · 로그 안 고지 줄 · 위기 안내 카드 · 막힌 입력 줄 · 호스트 `ExternalLinkModule` |
| [0126](0126-messenger-chat-settings.md) | 채택 | 테스트 9 | 대화 설정: 설정 탭 Chats 화면 · 먼저 보내는 메시지 시트 · 기억 화면 · 방 사이드바 기억 · 교정 방식 |
| [0127](0127-companion-push-target.md) | 채택 | 테스트 10 · 검사 도구 1 | 선톡 푸시 목적지 `companion-chat`: 그 인물의 방 · 열 수 없으면 목록 안내 · 미리보기 A/B의 칸 |
| [0128](0128-messenger-access.md) | 채택 | 테스트 9 | 메신저 탭 접근: 손님에게 가입 권유 · 시험 계정이 아닌 회원에게 「곧 열림」 · 설정 Chats 줄 숨김 |
| [0129](0129-correction-card-and-rating.md) | 채택 | 테스트 16 · 검사 도구 1 | 교정 카드 3종 · 고친 문장 다시 보내기 · 답 평가(👍 👎) |
| [0130](0130-push-console-segment-campaigns.md) | 채택 | 테스트 1 · 검사 도구 6 | 로컬 푸시 콘솔: 진행 단계별 맞춤 알림 · 대조군으로 알림마다 복귀 측정 |
| [0131](0131-companion-schema.md) | 제안 | 없음 | AI 컴패니언의 표는 `companion` 스키마에 둔다 (기존 `public` 표는 건드리지 않는다) |
| [0132](0132-companion-contract-package.md) | 제안 | 없음 | 컴패니언의 앱 ↔ 서버 계약은 `packages/companion-contract` 하나에서 정의하고, Edge Function에는 생성 사본을 둔다 |
| [0133](0133-companion-public-function-access.md) | 제안 | 없음 | 컴패니언 DB에는 `public.companion_*` 함수로만 닿는다 (앱용은 `authenticated`, 서버용은 `service_role`) |
| [0134](0134-companion-sse-streaming.md) | 제안 | 없음 | 컴패니언 답변은 SSE 하나로 흘리고, v1은 Supabase Realtime을 쓰지 않는다 |
| [0135](0135-companion-llm-vendor-layer.md) | 제안 | 없음 | 컴패니언의 LLM 호출은 자체 인터페이스 `CompanionLlm` 하나 뒤에 두고, 구현은 Anthropic 공식 SDK를 바로 쓴다 |
| [0136](0136-companion-memory-in-postgres.md) | 제안 | 없음 | 컴패니언 기억은 우리 Postgres(`companion` 스키마)에 직접 만든다 — 외부 메모리 서비스 없음, 의미 검색(pgvector)은 미룸 |
| [0137](0137-messenger-companion-server-source.md) | 채택 | 테스트 12 · 검사 도구 1 | 메신저를 컴패니언 서버에 잇기 1~2단계 (서버 모드 출처) |
| [0138](0138-messenger-delivery-failures.md) | 채택 | 테스트 6 | 메신저 서버 모드 배달 실패 1단계 (보내지 못한 글 · 끊긴 답 채우기 · 기록 실패) |
| [0139](0139-messenger-first-entry-guide.md) | 채택 | 테스트 5 · 검사 도구 1 | 메신저 첫 입장 안내 (하단 탭 NEW · 덕수쌤 목록 오버레이 · 방 코치마크) |
| [0140](0140-yeopjeon-launch.md) | 채택 | 테스트 7 · 검사 도구 2 | 엽전 출시: 서버 지갑 일원화 1단계 · 출시 모달 · 채팅 새 기능 모달 |
| [0141](0141-companion-unlock-episode-complete.md) | 채택 | 테스트 3 | 인물 해금 = 에피소드 완료 + 뒤 컷 (기획 해금 JSON 채택) |
| [0142](0142-messenger-motion.md) | 채택 | 없음 | 메신저 대화방 움직임 1순위 |
| [0143](0143-streak-rewards.md) | 채택 | 테스트 9 · 검사 도구 1 | 연속 학습(스트릭) 엽전 보상 |
| [0144](0144-subscriptions-revenuecat.md) | 채택 | 테스트 31 | 구독 · 엽전 팩: RevenueCat + 서버 정본 (1단계) |
| [0145](0145-content-level-5.md) | 채택 | 테스트 4 · 검사 도구 1 | 콘텐츠 수준 5 — staging 2026-11-10판의 새 모양을 읽는 앱 |
| [0146](0146-companion-snapshot-voice.md) | 제안 | 테스트 21 | 컴패니언 스냅샷 · 음성은 Supabase가 만든다 — 표 하나 `companion.media`, 요청은 바로 pending, 생성은 Edge 백그라운드 |
| [0147](0147-dependency-boundaries-lint.md) | 채택 | 검사 도구 2 | 모노레포 의존 방향을 린트로 강제 (core의 브라우저 전역 · UI · 어댑터 import 금지) |
| [0148](0148-coin-claim-valid-units.md) | 채택 | 테스트 1 · 검사 도구 2 | 학습 보상은 배포 콘텐츠에 있는 유닛에만 (엽전 지급 검증) |
| [0149](0149-bundle-size-ceiling-and-report.md) | 채택 | 테스트 4 · 검사 도구 6 · CI 1 | 번들 크기 — 게이트 대신 PR 증감 보고, 막는 것은 첫 실행 시간으로 정한 천장 |
| [0150](0150-companion-media-album.md) | 채택 | 테스트 13 · 검사 도구 1 | 사진 · 음성 2단계 — 앨범 · 사진 속 내 모습 · 다시 그리기 |
| [0151](0151-chat-output-guardrail-recovery.md) | 채택 | 테스트 1 | 출력 검사에 걸린 캐릭터 답은 화제를 돌려 한 번 다시 만든다 |
| [0152](0152-companion-romance-refusal-charge-unlock-message.md) | 채택 | 테스트 8 | 로맨스 완화(성인) · 일시 차단 대신 엽전 차감 · 해금 선톡 · 스냅샷 검사 노드 끔(성인) |
| [0153](0153-assembled-item-romanization-hint.md) | 채택 | 테스트 8 · 검사 도구 1 | 조립 문항 타일 로마자 · 힌트 |
| [0154](0154-messenger-open-to-members.md) | 채택 | 없음 | 메신저를 로그인한 일반 회원 모두에게 연다 |
| [0155](0155-chat-pricing-follows-server.md) | 채택 | 테스트 13 | 앱은 서버 요금 규칙을 따른다 — 체험 20통 · 첫 통부터 엽전 · 서버 지갑 잔액 |
| [0156](0156-chat-clear-and-sidebar.md) | 채택 | 테스트 6 | 대화 비우기(Clear chat) · 채팅 설정 사이드바 정리 — My profile · 상대 프로필 「→」 숨김 · 추천 답변 토글 |
| [0157](0157-content-prefetch-window.md) | 채택 | 테스트 6 | 배경 미리 받기 창 — 진행 중인 편 + 다음 1편만 그림 · 음성을 미리 받는다 |
| [0158](0158-story-translations-thai-burmese.md) | 채택 | 테스트 14 · 검사 도구 2 | 태국어 · 미얀마어는 이야기 번역 전용 언어로 연다 |
| [0159](0159-onboarding-swipe-autoplay-get-started.md) | 채택 | 테스트 10 | 온보딩 — 밀기 · 자동 넘김, 모든 스텝에 「Get started」, 첫 스텝은 도윤 · 편의점 앞 골목 |
| [0160](0160-subscription-entry-one-shop.md) | 채택 | 테스트 20 | 구독 입구 — 하나의 상점(엽전 \| Plans) · 머리 요금제 칩 · 구독 중 Plans |
| [0162](0162-suggested-friends.md) | 채택 | 테스트 12 · 검사 도구 1 | 추천 친구 줄 · 친구 찾기 — 인물 카탈로그 포트 · 엽전 먼저 만나기 |
| [0163](0163-purchase-pending-state.md) | 채택 | 테스트 12 | 구매 뒤 서버 확인 대기 — 알약 · 칩 스켈레톤 · 60초 따라잡기 |
| [0164](0164-companion-friends-pooled-trial-open-tier.md) | 채택 | 테스트 28 · 검사 도구 1 | 추천 친구 · 합산 체험 · 완화 수위 · 출시 스위치 |
| [0165](0165-bucket-episodes-not-coming-soon.md) | 채택 | 테스트 5 | 버킷에 있는 편은 「Coming soon」이 아니다 — 본문으로 서고, 차례가 된 편은 받기 상태를 표지에 보인다 |
| [0166](0166-guest-messenger-same-list.md) | 채택 | 테스트 16 | 비회원도 회원과 같은 메신저 목록 — 보내기는 로그인 권유 |
| [0167](0167-legal-documents-on-own-domain.md) | 채택 | 테스트 3 | 법률 문서(개인정보 처리방침 · 이용약관)를 우리 도메인의 랜딩에 싣는다 — 본문은 저장소, 영어 기준본 + 한국어 번역본 |
| [0168](0168-companion-romance-ladder.md) | 채택 | 테스트 5 | 로맨스 선 사다리 — 서연 · 해준 > 다은 · 건우 > 스토리 인물, 칩도 같은 선 |
| [0169](0169-more-menu-letters-wordbook.md) | 제안 | 테스트 43 · 검사 도구 3 | 바텀 메뉴 More — Letters(자모표 · 합치기 퀴즈) · My words(기기 단어장) · Letters 추천 |
| [0170](0170-weekly-ranking.md) | 채택 | 테스트 28 · 검사 도구 2 | 주간 순위(Lessons · Chat words) · 다섯째 탭 · 채팅 단어 |
| [0171](0171-dev-probes-out-of-release-bundle.md) | 채택 | 테스트 2 | 개발용 탐침 화면(손글씨 · 말하기)을 release 번들에서 뺀다 — `__DEV__` + 모듈 하나의 `sideEffects: false` |
| [0172](0172-answer-echo-all-items.md) | 채택 | 테스트 9 · 검사 도구 1 | 정답 뒤 음성을 될 수 있는 유형 모두에 · 수준 5 정답 음성 자리 · 효과음 뒤 틈 |
| [0173](0173-letters-audio.md) | 제안 | 테스트 6 · 검사 도구 4 | 글자 소리 — 41개 파일 · 자음은 「자음 + ㅏ」 · 합치기 퀴즈는 정답 효과음 뒤 한 번 |
| [0174](0174-signup-welcome-reward.md) | 채택 | 테스트 12 · 검사 도구 1 | 가입 보상: 새 계정에 엽전 100을 한 번 · 손님 지도 카드 · 보상 모달 · 칩으로 날기 |
| [0175](0175-push-campaign-reward.md) | 채택 | 테스트 13 · 검사 도구 6 | 푸시 캠페인 보상: 알림을 눌러 들어오면 엽전 N 또는 무제한 티켓 H시간 |
| [0176](0176-entry-basics-choice.md) | 채택 | 테스트 19 · 검사 도구 2 | 입장 선택 — 기초부터 / 바로 입장 · 알림 권한은 첫 스토리 뒤 |
| [0177](0177-answer-nudge-glow.md) | 채택 | 테스트 3 | 고민 힌트 — 다음 정답 조각에 번지는 브랜드 색 그림자 |
| [0178](0178-friend-stories.md) | 채택 | 테스트 60 · 검사 도구 3 | 친구 스토리 1단계 — 미리 만든 묶음 · 날마다 돌림 · 스토리마다 첫 답장 무료 · 알림은 선톡과 합쳐 하루 한 번 |
| [0179](0179-companion-snapshot-v2m.md) | 채택 | 테스트 2 | 스냅샷 v2m — 장면 설계(플랜) + 코드 조립 + 미리 합친 기준 그림 한 장 |
| [0180](0180-companion-common-requests-warmth.md) | 채택 | 테스트 3 | 자주 오는 요청 다듬기 — 연애 질문은 친밀도 구간대로 · 사진은 캐릭터가 버튼을 슬쩍 · AI라도 친구 하자 · 다른 메신저는 여기서 |
| [0181](0181-speech-no-match-retry.md) | 채택 | 테스트 9 | 말하기 — 못 알아들음은 「인식 불가」가 아니라 「다시 말하기」 |
| [0185](0185-ui-traditional-chinese-taiwan.md) | 채택 | 테스트 14 · 검사 도구 5 | 대만 중국어(번체, zh-TW)를 여덟째 화면 언어로 연다 · 서비스 기반 언어 검증을 테스트로 남긴다 |
| [0186](0186-first-day-unlimited-tickets.md) | 채택 | 테스트 14 | 첫날 무제한 티켓 — 튜토리얼을 끝낸 때부터 1시간, 회원만(개정 5 · 처음은 24시간) |
| [0188](0188-dialogue-romanization.md) | 채택 | 테스트 29 | 이야기 대화 · 레슨 문장에 로마자 줄을 세우고, 설정의 로마자 스위치 하나로 켜고 끈다 |
| [0189](0189-replay-audio-and-chip-sound.md) | 제안 | 테스트 14 · 검사 도구 2 | 지나간 한국어 문장 다시 듣기 · 소리 없는 문장은 회색 · 단어 칩 소리 |
| [0190](0190-chat-keyboard-two-way-guide.md) | 채택 | 테스트 10 | 채팅 방 안내: 키보드 두 갈래(내 언어 · Hangul keys) 단계 |
| [0191](0191-my-stories-reactions-as-chat.md) | 채택 | 테스트 28 | 내 스토리 2 — 친구 반응은 채팅 메시지 · 최대 둘 · 시간대 창 올리기 · 사진은 다음 단계 |
| [0192](0192-friend-story-generation.md) | 채택 | 테스트 6 | 친구 스토리 AI 생성 — 주간 기획 · 두 번 승인 · 인물별 빈도 · 잠긴 인물도 보임 |
| [0193](0193-companion-mission.md) | 채택 | 테스트 14 · 검사 도구 2 | 컴패니언 2단계 — 롤플레이 미션의 뼈대 (에피소드에 묶인 과업 대화 · 격리된 대화 · 미션 전용 프롬프트와 SQL · 코드가 계산하는 점수) |
| [0194](0194-my-stories.md) | 채택 | 테스트 33 · 검사 도구 2 | ADR-0194 내 스토리 — 단어 · 레슨 카드 · 친구 반응(LLM, 비용 상한) · 보관과 지우기 |
| [0195](0195-chat-suggestion-events.md) | 제안 | 테스트 5 | 채팅 답할 문장 추천: 보임 · 누름 · 보냄 이벤트 |
| [0196](0196-chat-plus-first-bonus.md) | 채택 | 테스트 8 | Chat Plus 첫 구독 보너스: 유료 기간이 처음 시작될 때 엽전 100을 계정당 한 번 |
| [0197](0197-chat-push-ask-card.md) | 채택 | 테스트 8 | 채팅 첫 답장 뒤 알림 권한 카드 |
| [0198](0198-profile-voice-sample-intro.md) | 채택 | 테스트 12 · 검사 도구 1 | 프로필 시트에 인물 목소리 견본을 넣고, 첫 말 칸을 견본 대본으로 바꾼다 |
| [0199](0199-my-story-photo-app.md) | 채택 | 테스트 10 · 검사 도구 2 | ADR-0199 내 스토리 사진 — 앱(고르기 · 찍기 · 줄이기 · 올리기 · 거절 · 확인 중) |
| [0200](0200-chat-reply-toast.md) | 채택 | 테스트 13 | 답장 도착 토스트 (채팅 목록 · 그 방 밖) |
| [0201](0201-spoken-answer-pronunciation-judge.md) | 채택 | 테스트 13 · 검사 도구 1 | 말하기 채점을 발음 기준으로: 띄어쓰기 · 받침 표기 · 작은 오차를 받고, 「통과」는 모범 정답과 함께 |
| [0202](0202-past-friend-stories.md) | 채택 | 테스트 1 | 지난 친구 스토리: 친구 하나의 최근 7일치를 10엽전으로 7일 동안 열기 (서버) |
| [0203](0203-companion-moderation-misfires.md) | 채택 | 테스트 4 | 판정 오탐 다듬기 — 낱말이 아니라 뜻으로 · 자기 얘기는 통과 · 캐릭터는 학습자에게 적극적으로 묻기 · AI는 먼저 말하지 않기 |
| [0206](0206-mic-permission-flow.md) | 채택 | 테스트 26 | 마이크 권한 · 인식 실패 흐름 — 사전 안내 · 거부 시트(설정 열기) · 다른 문구의 다시 말하기 |
| [0207](0207-sentry-ios-and-user-id.md) | 채택 | 테스트 5 | Sentry — iOS 연결 · 두 플랫폼 이벤트에 내부 사용자 id |
| [0208](0208-push-frequency-experiment.md) | 채택 | 테스트 3 · 검사 도구 1 | 자동 학습 푸시 — 빈도 실험(안 보냄 · 하루 1번 · 하루 2번)과 진도별 복귀 알림 |
| [0209](0209-ad-ticket.md) | 채택 | 테스트 12 | 광고 보고 티켓 1장 — 「Out of tickets」에만 · 서버 검증(SSV) 뒤 지급 · 하루 2회 · 실험 플래그 |
| [0210](0210-companion-memory-quality.md) | 채택 | 테스트 13 | 컴패니언 기억 다듬기 — 기억은 캐릭터마다 · 답 프롬프트 기억은 캐시를 깨지 않게 · 칩을 고른 말은 표시가 없어도 칩 · 뻔한 기억 빼기 · 상대 시간은 날짜로 · 문체 하나로 |
| [0211](0211-my-story-slot-timezone.md) | 채택 | 테스트 1 | 내 스토리 올리기 창의 시간대 — 기기 시차가 온보딩 나라보다 먼저, 시차 0이면 스토어 나라 → 서버가 아는 나라 |
| [0212](0212-answer-card-expand.md) | 채택 | 테스트 10 · 검사 도구 1 | 답하면 흰 카드가 펼쳐진다 — 공용 `RevealOnAnswer` · 잰 높이까지 전환 · 토큰 시간 · 측정 실패와 저사양은 A안 |
| [0213](0213-messenger-list-sync.md) | 채택 | 테스트 7 | 메신저 목록 맞추기 (푸시 없이 온 선톡 · 스토리 반응) |
| [0214](0214-wordbook-lexicon-audio.md) | D3 | 테스트 11 · 검사 도구 1 | 단어장 음성: staging 2026-11-28판 낱말 표 · 음성을 어디에 두고 어떻게 쓰나 |
| [0215](0215-companion-reply-knows-snapshots.md) | 채택 | 테스트 2 | 답 턴이 인물이 보낸 스냅샷을 안다 — 대화 창 안 완성 사진 최근 3장을 이번 턴 지시 끝에 |
| [0218](0218-companion-learner-speech-request.md) | 채택 | 테스트 3 | 학습자가 청한 말 단계 — 「존댓말로 해 주세요」 · 「반말해도 돼요」를 그 답부터 따르고 다시 청할 때까지 지킨다 |
| [0220](0220-tts-loudness-normalization.md) | 채택 | 테스트 4 | 서버 합성 음성(미션 상대역 · 메신저 음성 메시지)의 소리 크기 맞추기 |
