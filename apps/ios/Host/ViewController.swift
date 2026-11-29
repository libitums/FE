import UIKit

/// 호스트가 하는 일은 셋뿐이다 (ADR-0012 D2 · ADR-0017 D1):
/// LynxView를 전체 화면으로 띄우고, 번들을 로드하고, 네이티브 모듈을 제공한다.
/// 커스텀 UI를 만들지 않는다 — 화면은 전부 Lynx 쪽에 있다.
/// **커스텀 네이티브 엘리먼트도 만들지 않는다** (ADR-0017 D1이 명시로 더한 항목).
final class ViewController: UIViewController {
  private var lynxView: LynxView?
  private let crashErrorClient = CrashLynxErrorClient()

  override func viewDidLoad() {
    super.viewDidLoad()
    // Lynx가 첫 프레임을 그리기 전까지 비치는 색이다. 런치 스토리보드(주황)와 JS 스플래시(주황) 사이에
    // 흰 프레임이 끼지 않게 같은 브랜드 주황 `#F46B18`(`--libitum-color-brand-primary`)으로 둔다 —
    // Android의 창 배경(ADR-0049 D1 · D6)과 같은 값이다. 번들을 읽지 못하면 글자 없는 주황 한 면이 남는다.
    view.backgroundColor = UIColor(red: 0xF4 / 255, green: 0x6B / 255, blue: 0x18 / 255, alpha: 1)

    // 코어에 주는 배율입니다. JS에도 **이 값**을 보냅니다 — 실행 중 글자 크기가 바뀌어도 화면은 이
    // 배율로 그려지므로(아래 `observeContentSizeCategory`), 새 값을 보내면 글자는 옛 크기인데 배치만
    // 한 열로 바뀝니다.
    let coreFontScale = FontScale.current(compatibleWith: nil)
    self.coreFontScale = coreFontScale

    let lynxView = LynxView { builder in
      let config = LynxConfig(provider: TemplateProvider())
      // **개수 상한은 없다. 입장 조건 셋이 있다** (ADR-0017 D1이 ADR-0012 D2의
      // `두 번째 네이티브 모듈 금지` 한 항목을 대체했다 — 그 D2가 말한 "새 번호"가
      // ADR-0017이고 이미 채택됐다).
      //
      // 하나 더 열려면 셋을 **전부** 만족해야 한다: (1) 화면 목록이 요구하고 그 능력
      // 없이는 화면이 정체성을 잃는다, (2) 스택 안에 대체 경로가 0개임을 확인하고
      // 훑은 자리를 적었다, (3) `docs/e2e/`에 사람이 판정할 항목으로 적을 수 있다.
      //
      // **목록은 `docs/adr/README.md`의 호스트 모듈 표가 든다.** 아래 줄 수를 세지
      // 말고 그 표를 본다 — 표의 각 행이 곧 Android 이관 항목이기도 하다 (D5).
      // 재검토 트리거는 숫자로 적혀 있다: **모듈이 넷째로 요구되는 시점**,
      // **한 모듈의 메서드가 다섯을 넘는 시점** (D2).
      //
      // **앞엣것 둘은 이미 당겨졌다.** 손글씨 인식(LIB-263 탐침)이 첫 시점이었고,
      // 입장 조건 셋을 통과해 아래에 섰다 — 손으로 쓴 글자를 읽는 능력 없이는 그
      // 탐침이 물음 자체를 잃고, Lynx 쪽에 래스터화 수단이 0개이며(`canvas` 선언
      // 없음), 사람이 눈으로 판정할 수 있다. 로그인 화면의 소셜 셋(웹 인증 창)이
      // 일곱째 모듈로, Apple의 네이티브 시트(`AppleSignInModule`)가 여덟째 모듈로 다시
      // 당겼다 — Lynx에 시스템 브라우저 세션 API가 없고(ADR-0028), `docs/e2e/`에 사람이
      // 판정할 항목으로 적혀 있다.
      // 다음에 하나 더 여는 사람은 **트리거가 이미 여러 번 당겨진 뒤**라는 것을 알고
      // 연다 — 몇 번째인지는 `docs/adr/README.md`의 호스트 모듈 표가 센다.
      config.register(StorageModule.self)
      config.register(AudioPlaybackModule.self)
      config.register(SoundEffectsModule.self)
      config.register(CompletionAnnouncementModule.self)
      config.register(HandwritingRecognitionModule.self)
      config.register(HandwritingTraceModule.self)
      config.register(SpeechRecognitionModule.self)
      config.register(WebAuthenticationModule.self)
      config.register(AppleSignInModule.self)
      // 아홉째 — 방침 · 약관을 앱 위 브라우저로 연다(ADR-0033). 목적지는 고정 두 곳이다.
      config.register(LegalDocumentModule.self)
      // 열째 — 서버 푸시의 권한 · 기기 토큰 · 누른 알림(ADR-0034). 목적지는 URL이 아니라 JS가 아는 목록이다.
      config.register(PushNotificationModule.self)
      // 열한째 — iOS 기본 평점 창 요청(ADR-0036). 언제 청할지는 JS가 정한다.
      config.register(AppReviewModule.self)
      // App Store의 이 앱 페이지를 연다(ADR-0086). 목적지는 고정 한 곳이고, 언제 열지는 JS(강제 업데이트 화면)가 정한다.
      config.register(AppUpdateModule.self)
      // 에피소드 그림 · 소리를 앱 전용 폴더에 받아 둔다. 언제 받을지는 JS가 정한다.
      config.register(ContentFileModule.self)
      // 분석 이벤트에 싣는 연결 종류(ADR-0096). 감지기는 첫 이벤트 전에 첫 경로를 받도록 여기서 먼저 띄운다.
      NetworkStatusMonitor.shared.start()
      config.register(NetworkStatusModule.self)
      // 자유 대화 답을 SSE 블록 단위로 받는다(ADR-0124). `lynx.fetch`의 스트리밍은 iOS에서 본문을 잃는다.
      // 결과는 전역 이벤트 셋으로만 올라간다 — 출구는 아래 `startChatStreamEvents`가 잇는다.
      config.register(ChatStreamModule.self)
      // 위기 안내의 전화 · 웹 주소를 시스템에 넘긴다(ADR-0125). tel: 번호 · https만.
      config.register(ExternalLinkModule.self)
      // 내 스토리 사진 — 고르기 · 찍기 · 줄이기 · 올리기(ADR-0199). 보관함은 PHPicker라 사진 권한을 묻지 않는다.
      config.register(StoryPhotoModule.self)
      // 롤플레이 미션 음성 입력 녹음(16kHz mono WAV) · 올리기. 권한은 묻지 않는다 — 묻기는 SpeechRecognitionModule 흐름.
      // 진행(`missionRecorderTick` · `missionRecorderLimit`)은 `ChatStreamEvents` 출구로 JS에 간다.
      config.register(MissionRecorderModule.self)
      // 오류 수집에 로그인한 사용자의 내부 id 하나를 싣는다(ADR-0207 D3). DSN이 없어도 등록한다 — id만 잡고 보내지 않는다.
      config.register(CrashReportingModule.self)
      // Airbridge 이벤트 전달(ADR-0063). **설정이 있어 SDK가 시작된 빌드에서만** 등록한다 —
      // 없으면 JS의 `NativeModules`에 이 이름이 없고, 그것이 「보낼 곳 없음」의 신호다.
      if AirbridgeEvents.isStarted {
        config.register(AirbridgeEventsModule.self)
      }
      // 스토어 상품 · 구매 · 복원(ADR-0144 2단계). **공개 SDK 키가 있어 SDK가 시작된 빌드에서만** 등록한다 —
      // 없으면 JS의 다리는 꺼진 다리와 같고, 요금제 화면은 임시 추천 가격을 보인다.
      if PurchasesSDK.isStarted {
        config.register(PurchasesModule.self)
      }
      // 보상형 광고(ADR-0209 D10). **앱 ID가 있는 빌드에서만** 등록한다(Release는 샘플 앱 ID 불가) — 없으면 광고 줄이 서지 않는다.
      if RewardedAdSDK.config != nil {
        config.register(RewardedAdModule.self)
      }
      builder.config = config
      // Release 번들의 `/static/…` 이미지를 앱 번들 파일로 푼다(TemplateProvider.swift).
      // 이미지 서비스는 generic resource fetcher가 켜져 있을 때만 `shouldRedirectUrl`을
      // 부른다. 템플릿 fetcher는 두지 않으므로 번들 로드는 그대로 `TemplateProvider`가 맡는다.
      builder.enableGenericResourceFetcher = .true
      builder.mediaResourceFetcher = BundledMediaResourceFetcher()
      builder.screenSize = UIScreen.main.bounds.size
      // 시스템 글자 크기를 코어 배율로 넘긴다 (ADR-0020 D1).
      //
      // 이 줄은 원래 `= 1.0`이었다. 그것은 끄는 코드가 아니라 **프레임워크 기본값을
      // 다시 적은 것**이었고(`LynxBaseConfigurator.mm:26`), 그래서 「의도적으로 정한
      // 값」처럼 읽혀 아무도 의심하지 않았다. **켜는 코드가 없어서 꺼져 있었다.**
      builder.fontScale = coreFontScale
    }
    lynxView.layoutWidthMode = .exact
    lynxView.layoutHeightMode = .exact
    lynxView.translatesAutoresizingMaskIntoConstraints = true
    view.addSubview(lynxView)
    self.lynxView = lynxView
    // Lynx JS 오류를 수집 깔때기로(ADR-0207 D1). 로드 앞에 걸어야 첫 렌더의 오류도 받는다.
    lynxView.addLifecycleClient(crashErrorClient)

    // 앱 버전은 실행 중 바뀌지 않으니 로드 앞에 한 번만 건다(ADR-0086). `updateGlobalProps`는 키 단위로
    // 병합되므로 뒤에 오는 safe-area · 배율 · 동작 줄이기와 섞이지 않는다.
    lynxView.updateGlobalProps(with: AppVersion.current())
    lynxView.loadTemplate(fromURL: Self.templateURL, initData: nil)
    observeContentSizeCategory()
    observeOpenedPushNotification()
    observeReceivedPushNotification()
    observeAppBackground()
    observeOpenedDeeplink()
    observeReduceMotion()
    startContentSyncSignal()
    startChatStreamEvents()
    installEdgeSwipeBack()
  }

  /// 왼쪽 가장자리에서 오른쪽으로 끌면 JS에 「뒤로」를 알린다(QA I4-3 · ADR-0043 개정). 판정은 `EdgeSwipeBack`,
  /// 무엇을 닫을지는 JS의 뒤로가기 핸들러 스택이 정한다. Lynx의 스크롤 · 터치와 함께 인식되게 둔다(아래 delegate) —
  /// 세로 스크롤 화면에서 가장자리 끌기가 스크롤에 먹히지 않게.
  ///
  /// `UIScreenEdgePanGestureRecognizer`가 아니라 보통 끌기 인식기에 시작 자리(가장자리 띠) · 방향(가로) 조건을 건다 —
  /// 가장자리 인식기는 시뮬레이터 자동 조작(idb)의 터치에 서지 않아 확인할 길이 없었다. 기기 동작은 같다.
  private func installEdgeSwipeBack() {
    let recognizer = UIPanGestureRecognizer(
      target: self, action: #selector(edgeSwipeBackChanged(_:)))
    recognizer.delegate = self
    recognizer.cancelsTouchesInView = true
    view.addGestureRecognizer(recognizer)
    edgeSwipeRecognizer = recognizer
  }

  private weak var edgeSwipeRecognizer: UIPanGestureRecognizer?

  @objc private func edgeSwipeBackChanged(_ recognizer: UIPanGestureRecognizer) {
    guard recognizer.state == .ended else { return }
    let goesBack = EdgeSwipeBack.shouldGoBack(
      translationX: recognizer.translation(in: view).x,
      velocityX: recognizer.velocity(in: view).x)
    guard goesBack else { return }
    lynxView?.sendGlobalEvent(EdgeSwipeBack.eventName, withParams: [])
  }

  /// `ChatStreamModule`이 올리는 `chatStreamOpen` · `chatStreamEvent` · `chatStreamEnd`를 JS로 보낸다(메인 큐).
  private func startChatStreamEvents() {
    ChatStreamEvents.sink = { [weak self] name, args in
      self?.lynxView?.sendGlobalEvent(name, withParams: args)
    }
  }

  private var contentSyncSignal: ContentSyncSignalSource?

  /// 연결이 생기거나 앱이 포그라운드로 돌아오면 JS에 받을 기회를 알린다. 언제 · 무엇을 받을지는 JS가 정한다.
  private func startContentSyncSignal() {
    let source = ContentSyncSignalSource { [weak self] in
      self?.lynxView?.sendGlobalEvent("contentSyncOpportunity", withParams: [])
    }
    source.start()
    contentSyncSignal = source
  }

  /// 배율 **값**을 최신으로 유지한다. **화면은 다음 실행에 바뀐다** (ADR-0020 D2).
  ///
  /// **실시간 반영은 안 된다 — 재봤고 안 됐다.** `updateFontScale:`도
  /// `triggerLayout()`도 화면을 다시 그리지 않는다. `ElementManager::UpdateFontScale`
  /// (`element_manager.cc:722`)이 env를 갈고 스타일을 다시 계산하지만
  /// **렌더 파이프라인을 요청하지 않는다** — 바로 아래 `UpdateColorScheme`(:733)은
  /// 같은 자리에서 `RequestResolve(options)`를 부른다. `element_manager.cc` 전체에서
  /// `RequestResolve` 호출은 **그 한 자리뿐**이라 공개 API로 닿을 길이 없다.
  ///
  /// **그런데도 이 관찰자를 두는 이유**: 값을 안 갱신하면 나중에 무엇이든 전체
  /// 리레이아웃을 일으켰을 때 **옛 배율로 그려진다.** 값은 맞춰 두고 그리는 것만
  /// 못 하는 편이, 값까지 낡는 것보다 낫다.
  ///
  /// **이 주석이 「그 자리에서 커진다」로 되돌아가면 그것은 거짓이다.**
  /// 2026-09-04에 실기와 시뮬레이터 양쪽에서 안 되는 것을 확인했다.
  ///
  /// `registerForTraitChanges`는 iOS 17+이고 이 앱의 Deployment Target이 **17.4**다
  /// (PR #38 리뷰). `NotificationCenter` 관찰자를 손으로 등록·해제하지 않으므로
  /// `deinit`이 필요 없고, 클로저가 `self`를 강한 타입으로 받아 `[weak self]` 가드도
  /// 없다. **등록 해제를 잊어 새는 자리를 아예 만들지 않는 것이 요점이다.**
  private func observeContentSizeCategory() {
    registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) {
      (vc: ViewController, _) in
      guard let lynxView = vc.lynxView else { return }
      lynxView.updateFontScale(FontScale.current(compatibleWith: vc.traitCollection))
      // **이 한 줄로 화면이 바뀌지는 않는다.** 위 문서 주석에 적은 그대로다 —
      // `triggerLayout()`까지 붙여도 다시 그려지지 않았고, 실기와 시뮬레이터 양쪽에서
      // 확인했다(ADR-0020 D2). 그래도 부르는 이유는 **레이아웃이 실제로 도는 다른
      // 계기가 왔을 때 새 배율 위에서 돌게 하려는 것**이다.
      //
      // **이 줄이 없어도 지금 보이는 동작은 같다.** 지우고 싶으면 지워도 되지만,
      // 지운 뒤에 「실시간으로 안 바뀐다」를 새 결함으로 보고하지 마라 — 원래
      // 안 바뀐다.
      lynxView.triggerLayout()
    }
  }

  /// 번들을 어디서 읽을지는 **빌드 구성이 가른다** (ADR-0012 D2).
  /// Explorer처럼 입력창을 두지 않는다 — 호스트는 커스텀 UI를 만들지 않는다.
  ///
  /// - Debug   → dev 서버. 화면을 고치면 다시 켜기만 하면 된다
  /// - Release → 앱 번들에 들어 있는 `pnpm build` 산출물의 사본
  ///
  /// 포트가 다르거나 다른 기기의 서버를 볼 때는 실행 인자로 덮어쓴다.
  /// `xcrun simctl launch booted com.libitum.host --bundle-url=http://…`
  private static var templateURL: String {
    let flag = "--bundle-url="
    if let arg = ProcessInfo.processInfo.arguments.first(where: { $0.hasPrefix(flag) }) {
      return String(arg.dropFirst(flag.count))
    }
    #if DEBUG
      return "http://localhost:3000/main.lynx.bundle"
    #else
      return "main.lynx"
    #endif
  }

  /// 크기를 `viewDidLoad`가 아니라 여기서 잡는다.
  /// `viewDidLoad` 시점의 `view.frame`은 최종 크기가 아니라서 레이아웃이 어긋난다.
  ///
  /// **LynxView는 전체 화면이다.** 예전에는 safe area 안에만 두었는데, 그러면 상태바와
  /// 홈 인디케이터 뒤는 호스트 배경(그때는 흰색)이 칠해져 화면이 가장자리 색을 정할 수 없었다
  /// (브랜드색 스플래시가 위아래 흰 띠를 달고 떴다). 이제 가려지는 크기를 globalProps
  /// `safeAreaInsets`로 넘기고, 앱 셸이 그만큼 안쪽 여백을 잡는다(mobile `lib/safe-area.ts`).
  /// Lynx에는 `env(safe-area-inset-*)`가 없어 이 경로가 유일하다.
  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    guard let lynxView else { return }

    let insets = view.safeAreaInsets
    if insets != lastSafeAreaInsets {
      lastSafeAreaInsets = insets
      lynxView.updateGlobalProps(with: [
        "safeAreaInsets": [
          "top": insets.top,
          "bottom": insets.bottom,
          "left": insets.left,
          "right": insets.right,
        ],
      ])
    }

    publishViewportMetrics(width: view.bounds.width)

    let bounds = view.bounds
    guard lynxView.frame != bounds else { return }
    lynxView.frame = bounds
    lynxView.preferredLayoutWidth = bounds.width
    lynxView.preferredLayoutHeight = bounds.height
    lynxView.triggerLayout()
  }

  private var lastSafeAreaInsets: UIEdgeInsets?
  private var lastReducedMotion: Bool?
  private var coreFontScale: CGFloat = 1
  private var lastViewportMetrics: [String: Double]?

  /// 코어가 그리는 글자 배율과 화면 폭을 globalProps `fontScale` · `viewportWidth`로 넘긴다.
  /// 맵이 이 둘로 열 수(두 열 · 한 열)를 정한다(mobile `lib/viewport-metrics.ts`).
  ///
  /// safe-area · 동작 줄이기와 **따로** 보낸다(`updateGlobalProps`는 키 단위로 병합된다). 배율은
  /// 코어에 준 값으로 고정이고 폭만 바뀔 수 있다 — 앞서 보낸 것과 같으면 보내지 않는다.
  private func publishViewportMetrics(width: CGFloat) {
    let metrics = ViewportMetrics.globalProps(fontScale: coreFontScale, width: width)
    guard let lynxView, metrics != lastViewportMetrics else { return }
    lastViewportMetrics = metrics
    lynxView.updateGlobalProps(with: metrics)
  }

  /// 시스템 「동작 줄이기」를 globalProps `reducedMotion`으로 넘긴다.
  ///
  /// safe-area와 **따로** 보낸다. `updateGlobalProps`는 키 단위로 병합되므로(Lynx
  /// `LynxTemplateRender.mm` `updateGlobalPropsWithTemplateData:`) `safeAreaInsets`는 남는다.
  /// 현재 값을 한 번 보내고 이후에는 바뀐 값만 보낸다. `lynxView`가 만들어지고
  /// `loadTemplate`을 부른 뒤라 safe-area 첫 전송(`viewDidLayoutSubviews`)과 같은 시점이다.
  /// 로드 전에 닿지 못하더라도 `globalPropsMode: "event"`가 값이 오면 다시 그린다.
  ///
  /// 이 변화는 trait이 아니라 알림이라 `registerForTraitChanges`로 받을 수 없다.
  /// 셀렉터 방식이라 VC가 해제될 때 등록이 함께 풀린다 — 토큰을 들고 있을 필요가 없다.
  private func observeReduceMotion() {
    publishReducedMotion(UIAccessibility.isReduceMotionEnabled)
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(reduceMotionStatusDidChange),
      name: UIAccessibility.reduceMotionStatusDidChangeNotification,
      object: nil
    )
  }

  @objc private func reduceMotionStatusDidChange() {
    publishReducedMotion(UIAccessibility.isReduceMotionEnabled)
  }

  private func publishReducedMotion(_ enabled: Bool) {
    guard enabled != lastReducedMotion, let lynxView else { return }
    lastReducedMotion = enabled
    // Dictionary 오버로드는 Lynx가 Bool을 숫자 1로 바꿔 JS의 `=== true`가 깨지므로 TemplateData로 보낸다.
    lynxView.updateGlobalProps(with: ReducedMotion.templateData(enabled: enabled))
  }

  /// 앱이 켜진 채 알림을 누르면 JS에 알린다. JS는 이벤트를 받고 `takeOpened`로 목적지를 꺼낸다 —
  /// 이벤트에는 목적지를 싣지 않아, 꺼내는 자리가 하나다(ADR-0034).
  private func observeOpenedPushNotification() {
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(pushNotificationOpened),
      name: PushNotificationHub.openedNotification,
      object: nil
    )
  }

  @objc private func pushNotificationOpened() {
    lynxView?.sendGlobalEvent("pushNotificationOpened", withParams: [])
  }

  /// 앱이 앞에 있을 때 온 인물의 채팅 메시지 푸시(배너 없음) — 인물 id만 싣는다. JS가 그 방 기록을 다시 읽고 토스트를
  /// 띄울지 정한다(ADR-0200 개정).
  private func observeReceivedPushNotification() {
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(pushNotificationReceived(_:)),
      name: PushNotificationHub.receivedNotification,
      object: nil
    )
  }

  /// 앱이 뒤로 가면 JS에 알린다 — 내 스토리 보기의 다시 읽기가 멈춘다(ADR-0194 개정 ⟨살아 있는 보기⟩). 앞으로 오는 것은 `contentSyncOpportunity`.
  private func observeAppBackground() {
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(appDidEnterBackground),
      name: UIScene.didEnterBackgroundNotification,
      object: nil
    )
  }

  @objc private func appDidEnterBackground() {
    lynxView?.sendGlobalEvent("appDidEnterBackground", withParams: [])
  }

  @objc private func pushNotificationReceived(_ notification: Notification) {
    guard let characterId = notification.userInfo?["characterId"] as? String else { return }
    DispatchQueue.main.async { [weak self] in
      self?.lynxView?.sendGlobalEvent("pushNotificationReceived", withParams: [characterId])
    }
  }

  /// 켜진 앱에 Airbridge 딥링크가 오면 JS에 알린다. 링크는 싣지 않는다 — JS가 `takeOpenedDeeplink`로 꺼낸다(ADR-0080).
  private func observeOpenedDeeplink() {
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(deeplinkOpened),
      name: AirbridgeDeeplinks.openedNotification,
      object: nil
    )
  }

  @objc private func deeplinkOpened() {
    lynxView?.sendGlobalEvent("airbridgeDeeplinkOpened", withParams: [])
  }
}

extension ViewController: UIGestureRecognizerDelegate {
  /// 가장자리 띠에서 시작한 터치만 받는다 — 화면 가운데의 끌기(카드 넘기기 · 손글씨)는 건드리지 않는다.
  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch)
    -> Bool
  {
    guard gestureRecognizer === edgeSwipeRecognizer else { return true }
    return EdgeSwipeBack.startsAtEdge(x: touch.location(in: view).x)
  }

  /// 오른쪽으로 끄는 가로 움직임일 때만 선다 — 가장자리 근처의 세로 스크롤은 그대로 스크롤이다.
  func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
    guard gestureRecognizer === edgeSwipeRecognizer,
      let pan = gestureRecognizer as? UIPanGestureRecognizer
    else { return true }
    let velocity = pan.velocity(in: view)
    return EdgeSwipeBack.beginsRightward(velocityX: velocity.x, velocityY: velocity.y)
  }

  /// 가장자리 끌기는 Lynx 안의 스크롤 · 끌기 인식기와 함께 선다.
  func gestureRecognizer(
    _ gestureRecognizer: UIGestureRecognizer,
    shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer
  ) -> Bool {
    gestureRecognizer === edgeSwipeRecognizer || otherGestureRecognizer === edgeSwipeRecognizer
  }
}
