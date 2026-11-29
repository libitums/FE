package com.libitum.host;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Build;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.Window;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.lynx.tasm.LynxBooleanOption;
import com.lynx.tasm.LynxError;
import com.lynx.tasm.LynxView;
import com.lynx.tasm.LynxViewBuilder;
import com.lynx.tasm.LynxViewClient;
import com.lynx.react.bridge.Callback;
import com.lynx.react.bridge.JavaOnlyArray;
import com.lynx.tasm.utils.DisplayMetricsHolder;
import com.lynx.xelement.XElementBehaviors;
import java.util.Map;

public final class MainActivity extends Activity {
  private final Handler mainHandler = new Handler(Looper.getMainLooper());
  private Runnable backTimeout;
  private Callback authCallback;
  private String authScheme;
  private boolean leftForAuthentication;
  private AudioPlaybackController audioPlayback;
  private SoundEffectsController soundEffects;
  private SpeechRecognitionController speechRecognition;
  private MissionRecorder missionRecorder;
  PushNotificationController pushNotifications;
  StatusBarIconSync statusBarIcons;
  private LynxView lynxView;
  private Map<String, Object> lastSafeAreaInsets;
  // 코어에 준 글자 배율입니다. 배율이 바뀌면 Activity가 다시 서므로(configChanges에 fontScale이 없다)
  // onCreate의 값이 곧 코어가 그리는 값입니다.
  private float coreFontScale = 1f;
  private Map<String, Object> lastViewportMetrics;
  private final ReducedMotionWatcher reducedMotionWatcher = new ReducedMotionWatcher();
  private Boolean lastReducedMotion;
  private final SystemBackGate backGate = new SystemBackGate();
  /** 링크가 오면 JS에 알린다. static에 걸리므로 onDestroy에서 푼다(ADR-0080). */
  private Runnable deeplinkListener;
  private OnBackInvokedCallback backCallback;
  private final PushTokenRefreshRelay.Listener tokenRefreshListener = this::sendPushTokenRefreshed;
  /** 앞(resumed)에 있는 동안만 건다 — 그때 온 인물의 채팅 메시지 푸시는 알림 대신 JS로(ADR-0200 개정). */
  private final ForegroundPush.Listener chatPushListener = this::sendPushReceived;
  private ContentSyncSignal contentSync;
  private ConnectivityManager.NetworkCallback networkCallback;
  /** 내 스토리 사진 고르기 · 찍기(ADR-0199). StoryPhotoModule이 메인 스레드에서 쓴다. */
  StoryPhotoPicker storyPhotos;

  @Override protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    // 재생 중이 아닐 때도 볼륨 키가 벨소리가 아니라 미디어 볼륨을 움직이게 한다. 앱 소리는 전부 USAGE_MEDIA다.
    setVolumeControlStream(AudioManager.STREAM_MUSIC);
    layoutEdgeToEdge();
    statusBarIcons = new StatusBarIconSync(getWindow());
    boolean bundled = !BuildConfig.DEBUG;
    String override = getIntent().getStringExtra("bundle-url");
    String templateUrl = HostPaths.template(BuildConfig.DEBUG, override);
    LynxViewBuilder builder = new LynxViewBuilder();
    builder.setTemplateProvider(new AndroidTemplateProvider(this));
    builder.setEnableGenericResourceFetcher(LynxBooleanOption.TRUE);
    // 켜 둔 채 가져오기가 없으면 앱 글꼴(`@font-face`)이 그려지지 않는다(ADR-0107). Debug는 아래 DebugSupport가 바꾼다.
    builder.setGenericResourceFetcher(new UnavailableResourceFetcher());
    coreFontScale = getResources().getConfiguration().fontScale;
    builder.setFontScale(coreFontScale);
    builder.addBehaviors(new XElementBehaviors().create());
    builder.registerModule("StorageModule", StorageModule.class);
    builder.registerModule("WebAuthenticationModule", WebAuthenticationModule.class, this);
    builder.registerModule("LegalDocumentModule", LegalDocumentModule.class, this);
    builder.registerModule("CompletionAnnouncementModule", CompletionAnnouncementModule.class,
        getWindow().getDecorView());
    audioPlayback = new AudioPlaybackController(this);
    builder.registerModule("AudioPlaybackModule", AudioPlaybackModule.class, audioPlayback);
    soundEffects = new SoundEffectsController(this);
    builder.registerModule("SoundEffectsModule", SoundEffectsModule.class, soundEffects);
    speechRecognition = new SpeechRecognitionController(this);
    builder.registerModule("SpeechRecognitionModule", SpeechRecognitionModule.class,
        speechRecognition);
    // 한국어 인식 팩 내려받기 진행률(0~100)을 JS에 알린다(ADR-0017 2026-11-19 적용 기록).
    speechRecognition.setProgressSink(percent -> {
      JavaOnlyArray args = new JavaOnlyArray();
      args.pushInt(percent);
      sendChatStreamEvent("speechKoreanPackProgress", args);
    });
    // 롤플레이 미션 음성 입력 녹음(16kHz mono WAV) · 올리기. 권한은 묻지 않는다 — 묻기는 SpeechRecognitionModule 흐름.
    // 진행(tick · 30초 상한)은 SSE와 같은 출구로 JS에 보낸다.
    missionRecorder = new MissionRecorder(this);
    missionRecorder.setSink(new MissionRecorder.Sink() {
      @Override public void tick(double seconds, double level) {
        JavaOnlyArray args = new JavaOnlyArray();
        args.pushDouble(seconds);
        args.pushDouble(level);
        sendChatStreamEvent("missionRecorderTick", args);
      }

      @Override public void limit() {
        sendChatStreamEvent("missionRecorderLimit", new JavaOnlyArray());
      }
    });
    builder.registerModule("MissionRecorderModule", MissionRecorderModule.class, missionRecorder);
    builder.registerModule("HandwritingTraceModule", HandwritingTraceModule.class);
    builder.registerModule("ContentFileModule", ContentFileModule.class);
    // 분석 이벤트에 싣는 연결 종류(ADR-0096). 이미 있는 ACCESS_NETWORK_STATE만 쓴다.
    builder.registerModule("NetworkStatusModule", NetworkStatusModule.class);
    // 자유 대화 답을 SSE 블록 단위로 받는다(ADR-0124). 결과는 전역 이벤트 셋으로만 — 출구는 sendChatStreamEvent.
    builder.registerModule("ChatStreamModule", ChatStreamModule.class);
    ChatStreamModule.setSink(this::sendChatStreamEvent);
    // 위기 안내의 전화 · 웹 주소를 시스템에 넘긴다(ADR-0125). tel: 번호 · https만.
    builder.registerModule("ExternalLinkModule", ExternalLinkModule.class, this);
    // 내 스토리 사진 — 고르기 · 찍기 · 줄이기 · 올리기(ADR-0199). 사진 고르기는 Photo Picker, 찍기는 카메라 앱(권한 선언 없음).
    storyPhotos = new StoryPhotoPicker(this);
    builder.registerModule("StoryPhotoModule", StoryPhotoModule.class, this);
    // 측정 빌드의 성능 기록(ADR-0105 D2). JS가 PUBLIC_PERF_PROBE=1일 때만 부른다.
    builder.registerModule("PerfLogModule", PerfLogModule.class);
    builder.registerModule("AppReviewModule", AppReviewModule.class, this);
    // Google Play의 이 앱 페이지를 연다(ADR-0086). 목적지는 고정이고, 언제 열지는 JS(강제 업데이트 화면)가 정한다.
    builder.registerModule("AppUpdateModule", AppUpdateModule.class, this);
    pushNotifications = new PushNotificationController(this);
    builder.registerModule("PushNotificationModule", PushNotificationModule.class, pushNotifications);
    builder.registerModule("SystemBackModule", SystemBackModule.class, this);
    // 오류 수집에 로그인한 사용자의 내부 id 하나를 싣는다(ADR-0207). 이메일 · 이름 · IP는 받지 않는다.
    builder.registerModule("CrashReportingModule", CrashReportingModule.class);
    DebugSupport.configure(builder);
    AirbridgeEvents.configure(builder);
    // 스토어 상품 · 구매 · 복원(ADR-0144 2단계) — SDK 키가 있어 시작된 빌드에서만 등록한다.
    PurchasesSdk.configure(builder, this);
    // 보상형 광고(ADR-0209) — AdMob 값이 있어 시작된 빌드에서만 등록한다. 없으면 광고 줄이 서지 않는다.
    RewardedAdSdk.configure(builder, this);
    lynxView = builder.build(this);
    // Airbridge 딥링크가 들어오면 JS에 알린다 — 링크는 싣지 않고 JS가 takeOpenedDeeplink로 꺼낸다(ADR-0080).
    deeplinkListener = () -> mainHandler.post(() -> {
      if (lynxView != null) lynxView.sendGlobalEvent("airbridgeDeeplinkOpened", new JavaOnlyArray());
    });
    AirbridgeEvents.setDeeplinkListener(deeplinkListener);
    lynxView.setImageInterceptor(new HostImageInterceptor(bundled, templateUrl));
    lynxView.addLynxViewClient(new LynxViewClient() {
      @Override public void onFirstScreen() {
        // Same main thread call as the page patch, so the icons flip with the surface (no post).
        if (!isFinishing() && !isDestroyed()) statusBarIcons.sync(lynxView);
        mainHandler.post(() -> AccessibilityTapBridge.sync(lynxView));
      }

      @Override public void onPageUpdate() {
        if (!isFinishing() && !isDestroyed()) statusBarIcons.sync(lynxView);
        mainHandler.post(() -> AccessibilityTapBridge.sync(lynxView));
      }

      @Override public void onReceivedError(LynxError error) {
        CrashReporting.onLynxError(error);
      }
    });
    setContentView(lynxView);
    publishSafeAreaInsets();
    publishViewportMetrics();
    // 앱 버전은 실행 중 바뀌지 않으니 로드 앞에 한 번만 건다(ADR-0086). 키 단위 병합이라 다른 값과 섞이지 않는다.
    lynxView.updateGlobalProps(AppVersion.globalProps(BuildConfig.VERSION_NAME, BuildConfig.VERSION_CODE));
    // 앱 글꼴을 `app.css`의 `@font-face`가 읽는 자리에 둔다(ADR-0092). 템플릿을 그리기 전이어야 한다.
    AppFonts.install(this);
    // safe area와 따로 보낸다(updateGlobalProps는 키 단위 병합). 로드 앞에 첫 값을 걸어 둔다.
    publishReducedMotion(reducedMotionWatcher.read(getContentResolver()));
    reducedMotionWatcher.start(getContentResolver(), mainHandler, this::publishReducedMotion);
    pushNotifications.captureOpened();
    lynxView.renderTemplateUrl(templateUrl, "");
    registerBackCallback();
    PushTokenRefreshRelay.PROCESS.attach(tokenRefreshListener);
    watchNetwork();
  }

  /**
   * 기본 네트워크가 「없음 → 있음」으로 바뀔 때 `contentSyncOpportunity`를 보낸다(셀룰러 포함). 등록
   * 직후의 첫 보고는 보내지 않는다 — 실행 시작은 JS가 스스로 돈다. 결정은 ContentSyncSignal이 한다.
   */
  private void watchNetwork() {
    ConnectivityManager connectivity = getSystemService(ConnectivityManager.class);
    if (connectivity == null) return;
    final ContentSyncSignal signal = new ContentSyncSignal(connectivity.getActiveNetwork() != null);
    contentSync = signal;
    networkCallback = new ConnectivityManager.NetworkCallback() {
      @Override public void onAvailable(Network network) {
        if (signal.onNetworkAvailable(network)) sendContentSyncOpportunity();
      }

      @Override public void onLost(Network network) {
        signal.onNetworkLost(network);
      }
    };
    try {
      connectivity.registerDefaultNetworkCallback(networkCallback);
    } catch (RuntimeException error) {
      networkCallback = null;
    }
  }

  // 연결 스레드에서 불리므로 UI 스레드로 옮겨 보낸다.
  private void sendContentSyncOpportunity() {
    mainHandler.post(() -> {
      if (lynxView == null || isFinishing() || isDestroyed()) return;
      lynxView.sendGlobalEvent("contentSyncOpportunity", new JavaOnlyArray());
    });
  }

  // OkHttp 스레드에서 불리므로 UI 스레드로 옮겨 보낸다. 순서는 mainHandler가 지킨다.
  private void sendChatStreamEvent(String name, JavaOnlyArray args) {
    mainHandler.post(() -> {
      if (lynxView == null || isFinishing() || isDestroyed()) return;
      lynxView.sendGlobalEvent(name, args);
    });
  }

  // Called on the FCM executor thread; the global event goes out on the main thread, never queued.
  private void sendPushTokenRefreshed() {
    mainHandler.post(() -> {
      if (lynxView == null || isFinishing() || isDestroyed()) return;
      lynxView.sendGlobalEvent("pushTokenRefreshed", new JavaOnlyArray());
    });
  }

  // Called on the FCM executor thread; carries only the character id (JS re-reads that room).
  private void sendPushReceived(String characterId) {
    mainHandler.post(() -> {
      if (lynxView == null || isFinishing() || isDestroyed()) return;
      JavaOnlyArray args = new JavaOnlyArray();
      args.pushString(characterId);
      lynxView.sendGlobalEvent("pushNotificationReceived", args);
    });
  }

  // API 33+ goes through the back-invoked dispatcher; 26-32 uses onBackPressed().
  private void registerBackCallback() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return;
    backCallback = this::handleSystemBack;
    getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
        OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
  }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    handleSystemBack();
  }

  // Executes the gate's decision; the decision itself lives in SystemBackGate.
  private void handleSystemBack() {
    switch (backGate.press()) {
      case FINISH:
        finish();
        break;
      case DISPATCH:
        final String token = backGate.pendingToken();
        JavaOnlyArray args = new JavaOnlyArray();
        args.pushString(token);
        lynxView.sendGlobalEvent("systemBackPressed", args);
        backTimeout = () -> resolveBack(backGate.timeout(token));
        mainHandler.postDelayed(backTimeout, SystemBackGate.ACK_TIMEOUT_MS);
        break;
      case IGNORE:
      default:
        break;
    }
  }

  private void resolveBack(SystemBackGate.Resolution resolution) {
    if (resolution == SystemBackGate.Resolution.MOVE_TO_BACK && !isFinishing() && !isDestroyed()) {
      moveTaskToBack(true);
    }
  }

  // Called by SystemBackModule from the JS thread; the gate is main-thread only.
  void onSystemBackReady() {
    mainHandler.post(() -> {
      if (!isFinishing() && !isDestroyed()) backGate.markReady();
    });
  }

  void onSystemBackResponse(String token, String outcome) {
    mainHandler.post(() -> {
      if (!isFinishing() && !isDestroyed()) resolveBack(backGate.respond(token, outcome));
    });
  }

  /**
   * LynxView는 시스템 바 뒤까지 전체 화면이다(iOS 호스트와 같다). targetSdk 35부터는 시스템이
   * 이를 강제하므로 버전과 무관하게 같은 배치를 쓴다. 가려지는 크기는 globalProps
   * `safeAreaInsets`로 넘기고 앱 셸이 그만큼 안쪽 여백을 잡는다(mobile `lib/safe-area.ts`).
   */
  private void layoutEdgeToEdge() {
    Window window = getWindow();
    WindowCompat.setDecorFitsSystemWindows(window, false);
    window.setStatusBarColor(Color.TRANSPARENT);
    window.setNavigationBarColor(Color.TRANSPARENT);
    WindowInsetsControllerCompat bars =
        WindowCompat.getInsetsController(window, window.getDecorView());
    bars.setAppearanceLightStatusBars(true);
    bars.setAppearanceLightNavigationBars(true);
  }

  // 같은 값이면 보내지 않는다. 호출은 메인 루퍼다(onCreate, mainHandler 기반 ContentObserver).
  private void publishReducedMotion(boolean enabled) {
    if (lynxView == null || (lastReducedMotion != null && lastReducedMotion == enabled)) return;
    lastReducedMotion = enabled;
    lynxView.updateGlobalProps(ReducedMotion.globalProps(enabled));
  }

  private void publishSafeAreaInsets() {
    ViewCompat.setOnApplyWindowInsetsListener(lynxView, (view, windowInsets) -> {
      Insets insets = windowInsets.getInsets(
          WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
      // 시스템 바 중 터치를 가로채는 아래 높이(3버튼). 제스처는 0이다.
      int tappableBottom =
          windowInsets.getInsets(WindowInsetsCompat.Type.tappableElement()).bottom;
      Map<String, Object> props = SafeAreaInsets.globalProps(insets.top, insets.bottom,
          insets.left, insets.right, tappableBottom, getResources().getDisplayMetrics().density);
      if (!props.equals(lastSafeAreaInsets)) {
        lastSafeAreaInsets = props;
        lynxView.updateGlobalProps(props);
      }
      return windowInsets;
    });
  }

  /**
   * manifest `configChanges`가 선언한 값은 Activity를 재생성하지 않고 여기로 온다. Lynx는 구성
   * 변경을 스스로 듣지 않으므로 LynxView 크기(viewport)만 측정이 따라가고, 화면 크기와 safe area는
   * 호스트가 다시 넘긴다. 무엇이 바뀌었는지 가르지 않는다 — 값이 같으면 둘 다 아무 일도 하지 않는다.
   */
  @Override public void onConfigurationChanged(Configuration newConfig) {
    super.onConfigurationChanged(newConfig);
    if (lynxView == null || isFinishing() || isDestroyed()) return;
    DisplayMetrics screen = DisplayMetricsHolder.getRealScreenDisplayMetrics(this);
    lynxView.updateScreenMetrics(screen.widthPixels, screen.heightPixels);
    ViewCompat.requestApplyInsets(lynxView);
    publishViewportMetrics();
  }

  /**
   * 코어가 그리는 글자 배율과 화면 폭(dp)을 globalProps `fontScale` · `viewportWidth`로 넘긴다. 맵이 이
   * 둘로 열 수(두 열 · 한 열)를 정한다. safe area · 동작 줄이기와 따로 보낸다(키 단위 병합). 값이
   * 앞서 보낸 것과 같으면 보내지 않는다.
   */
  private void publishViewportMetrics() {
    if (lynxView == null) return;
    DisplayMetrics metrics = getResources().getDisplayMetrics();
    Map<String, Object> props =
        ViewportMetrics.globalProps(coreFontScale, metrics.widthPixels, metrics.density);
    if (props.equals(lastViewportMetrics)) return;
    lastViewportMetrics = props;
    lynxView.updateGlobalProps(props);
  }

  void startWebAuthentication(String url, String scheme, Callback callback) {
    if (authCallback != null) {
      callback.invoke(WebAuthenticationModule.payload("already-active", null));
      return;
    }
    authCallback = callback;
    authScheme = scheme;
    leftForAuthentication = false;
    try {
      new CustomTabsIntent.Builder().build().launchUrl(this, Uri.parse(url));
    } catch (RuntimeException error) {
      finishWebAuthentication("failed", null);
    }
  }

  @Override protected void onPause() {
    if (authCallback != null) leftForAuthentication = true;
    ForegroundPush.PROCESS.detach(chatPushListener);
    super.onPause();
  }

  @Override protected void onResume() {
    super.onResume();
    ForegroundPush.PROCESS.attach(chatPushListener);
    // Airbridge 딥링크 · App Link(ADR-0080). onNewIntent가 setIntent한 새 Intent도 여기서 읽힌다.
    AirbridgeEvents.handleDeeplink(getIntent());
    if (leftForAuthentication && authCallback != null) {
      // A browser close resumes us without a redirect. Allow an incoming redirect intent first.
      Callback pending = authCallback;
      mainHandler.postDelayed(() -> {
        if (authCallback == pending) finishWebAuthentication("cancelled", null);
      }, 500);
    }
  }

  @Override protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    setIntent(intent);
    if (pushNotifications != null && pushNotifications.captureOpened() && lynxView != null) {
      lynxView.sendGlobalEvent("pushNotificationOpened", new JavaOnlyArray());
    }
    String callbackUrl = intent.getDataString();
    if (authCallback != null && WebAuthContract.expectedRedirect(callbackUrl, authScheme)) {
      finishWebAuthentication("completed", callbackUrl);
    }
  }

  private void finishWebAuthentication(String status, String callbackUrl) {
    Callback callback = authCallback;
    if (callback == null) return;
    authCallback = null;
    authScheme = null;
    leftForAuthentication = false;
    callback.invoke(WebAuthenticationModule.payload(status, callbackUrl));
  }

  @Override protected void onDestroy() {
    ChatStreamModule.setSink(null);
    reducedMotionWatcher.stop();
    if (networkCallback != null) {
      ConnectivityManager connectivity = getSystemService(ConnectivityManager.class);
      if (connectivity != null) {
        try {
          connectivity.unregisterNetworkCallback(networkCallback);
        } catch (RuntimeException ignored) {
          // 이미 해제됐다.
        }
      }
      networkCallback = null;
    }
    PushTokenRefreshRelay.PROCESS.detach(tokenRefreshListener);
    AirbridgeEvents.clearDeeplinkListener(deeplinkListener);
    if (backTimeout != null) {
      mainHandler.removeCallbacks(backTimeout);
      backTimeout = null;
    }
    if (backCallback != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
      backCallback = null;
    }
    finishWebAuthentication("failed", null);
    if (audioPlayback != null) audioPlayback.stop();
    if (soundEffects != null) soundEffects.release();
    if (speechRecognition != null) speechRecognition.destroy();
    if (missionRecorder != null) missionRecorder.destroy();
    if (pushNotifications != null) pushNotifications.destroy();
    if (storyPhotos != null) storyPhotos.destroy();
    super.onDestroy();
  }

  // 사진 고르기 · 찍기 결과(ADR-0199). plain Activity라 registerForActivityResult 대신 여기로 온다.
  @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
    if (storyPhotos != null && storyPhotos.onActivityResult(requestCode, resultCode, data)) return;
    super.onActivityResult(requestCode, resultCode, data);
  }

  @Override public void onRequestPermissionsResult(
      int requestCode, String[] permissions, int[] grantResults) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    if (speechRecognition != null) speechRecognition.onRequestPermissionsResult(requestCode);
    if (pushNotifications != null) pushNotifications.onRequestPermissionsResult(requestCode);
  }

  @Override protected void onStart() {
    super.onStart();
    if (audioPlayback != null) audioPlayback.startHost();
    // 첫 onStart는 실행 시작이라 JS가 스스로 돈다. 두 번째 이후만 포그라운드 복귀다.
    if (contentSync != null && contentSync.onStart()) sendContentSyncOpportunity();
  }

  @Override protected void onStop() {
    if (audioPlayback != null) audioPlayback.interrupt();
    if (soundEffects != null) soundEffects.stopAll();
    if (speechRecognition != null) speechRecognition.interrupt();
    // 앱이 뒤로 감 — 내 스토리 보기의 다시 읽기가 멈춘다(ADR-0194 개정 ⟨살아 있는 보기⟩). 앞으로 오는 것은 contentSyncOpportunity.
    if (lynxView != null) lynxView.sendGlobalEvent("appDidEnterBackground", new JavaOnlyArray());
    super.onStop();
  }
}
