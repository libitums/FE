import CoreGraphics

/// iOS 왼쪽 가장자리 스와이프 뒤로가기의 판정이다(QA I4-3 · ADR-0043 개정).
///
/// 호스트에는 `UINavigationController`가 없어 시스템의 interactive pop이 없다 — 화면 스택은 전부 JS(`Nav`)에 있다.
/// 그래서 가장자리 끌기를 `ViewController`가 직접 받고, 손을 뗄 때 이 판정이 「뒤로」라고 하면 JS에 전역 이벤트
/// `edgeSwipeBack` 하나를 보낸다. 무엇을 닫을지는 JS의 뒤로가기 핸들러 스택이 정한다(Android 뒤로가기와 같은 스택).
/// 끄는 동안 뒤 화면이 따라 보이는 미리보기는 없다 — 뒤 화면이 Lynx 안에 그려져 있지 않다.
enum EdgeSwipeBack {
  static let eventName = "edgeSwipeBack"
  /// 이만큼(pt) 오른쪽으로 끌고 놓으면 뒤로 간다.
  static let minimumDistance: CGFloat = 80
  /// 짧게 튕겨도 이 속도(pt/s) 이상이고 `flickDistance` 이상 끌었으면 뒤로 간다.
  static let flickVelocity: CGFloat = 600
  static let flickDistance: CGFloat = 24
  /// 터치가 이 폭(pt)의 왼쪽 띠 안에서 시작해야 가장자리 끌기다. 화면 여백(16)보다 넓지 않게 둔다.
  static let edgeWidth: CGFloat = 20

  /// 터치 시작 x가 왼쪽 가장자리 띠 안인가. 유한하지 않거나 음수면 아니다.
  static func startsAtEdge(x: CGFloat) -> Bool {
    x.isFinite && x >= 0 && x <= edgeWidth
  }

  /// 끌기가 서는 순간 오른쪽으로 · 세로보다 가로로 더 빠르게 움직이는가.
  static func beginsRightward(velocityX: CGFloat, velocityY: CGFloat) -> Bool {
    guard velocityX.isFinite, velocityY.isFinite else { return false }
    return velocityX > 0 && velocityX > abs(velocityY)
  }

  /// 놓는 순간의 가로 이동 · 속도로 판정한다. 왼쪽으로 빠르게 되돌리며 놓으면 취소다. 유한하지 않은 값은 취소다.
  static func shouldGoBack(translationX: CGFloat, velocityX: CGFloat) -> Bool {
    guard translationX.isFinite, velocityX.isFinite else { return false }
    if velocityX <= -flickVelocity { return false }
    if translationX >= minimumDistance { return true }
    return translationX >= flickDistance && velocityX >= flickVelocity
  }
}
