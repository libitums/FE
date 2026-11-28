import UIKit

/// 시스템 글자 크기 설정을 Lynx가 아는 배율 하나로 옮긴다 (ADR-0020).
///
/// **왜 호스트가 이 값을 만드나.** Lynx 코어는 배율을 *받아서* 쓴다
/// (`shell_->SetFontScale()` → `lynx_env_config.font_scale_`). 그 값을 시스템에서
/// 읽어 오는 코드는 프레임워크에 없다 — 기본값이 `1.0`이고
/// (`LynxBaseConfigurator.mm:26`) 아무도 바꾸지 않으면 그대로 `1.0`이다.
/// **끄는 코드가 있어서 꺼진 것이 아니라, 켜는 코드가 없어서 꺼져 있었다.**
///
/// **왜 Lynx가 가진 표를 안 쓰나.** `LynxTextStyle.m:100`에
/// `fontScaleWithSizeCategory:`가 있지만 그것은 **iOS 11 미만 폴백 경로 전용**이고
/// (같은 파일 `applyFontScaling:`), 그나마 그 경로는 요소별 `enable-font-scaling`이
/// 켜져야 돈다. 우리는 (A) 코어 배율로 가기로 했으므로 그 표에 닿지 않는다.
///
/// **왜 표를 손으로 안 적나.** `UIFontMetrics`가 Apple의 정본이고 OS가 매핑을
/// 바꾸면 따라간다. 손으로 적은 표는 그날 낡는다.
enum FontScale {
  /// `.body` 기준 배율. 기본 설정(`.large`)에서 `1.0`이고 `maximum`을 넘지 않는다.
  ///
  /// `100`을 기준수로 두는 것은 반올림 오차를 줄이려는 것뿐이다 — `scaledValue`가
  /// 정수 pt를 받아 정수 pt를 내는 자리가 있어서 작은 수로 나누면 배율이 계단이 된다.
  static func current(compatibleWith traits: UITraitCollection?) -> CGFloat {
    let base: CGFloat = 100
    // `compatibleWith`가 이미 `UITraitCollection?`를 받는다 — `nil`이면 현재 기기의
    // trait을 쓴다. 손으로 언래핑하지 않는다 (PR #38 리뷰).
    let scaled = UIFontMetrics(forTextStyle: .body).scaledValue(for: base, compatibleWith: traits)
    return capped(scaled / base)
  }

  /// 코어에 넘길 배율의 상한이다 (ADR-0020 정정 기록 2026-11-28).
  ///
  /// **Android 시스템 글꼴 최대와 같은 값이다.** 화면들은 Android 2.0에서 재 왔고, iOS 접근성 크기(AX3 2.35 ~
  /// AX5 약 3.1)는 그 밖이라 시작 시트 · 그림 문항 · 대화방 키보드가 한꺼번에 깨졌다(QA I5-1 ~ I5-3). 2.0은
  /// WCAG 1.4.4가 요구하는 200%이기도 하다. 그 위의 배율은 이 값으로 그린다.
  static let maximum: CGFloat = 2.0

  /// 시스템 배율을 코어에 넘길 값으로 바꾼다. 상한을 넘으면 상한, 못 읽은 값(유한한 양수가 아님)이면 기본 `1`이다.
  static func capped(_ scale: CGFloat) -> CGFloat {
    guard scale.isFinite, scale > 0 else { return 1 }
    return min(scale, maximum)
  }
}
