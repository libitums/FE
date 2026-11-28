import CoreGraphics
import XCTest

@testable import Host

/// `ViewportMetrics`의 순수 부분(globalProps 페이로드)을 잰다(HI1 · HI2).
/// **여기가 못 지는 것** — 실제 전송 시점, 실행 중 폭 변화 반영, 글자 크기를 바꿔도 코어에 준 배율이
/// 실행 시 값으로 고정되는지는 e2e의 몫이다.
final class ViewportMetricsTests: XCTestCase {
  // HI1: 키는 `fontScale` · `viewportWidth` 둘이고 값은 Double로 읽힌다.
  func testHI1GlobalPropsCarryBothValuesAsDoubles() {
    XCTAssertEqual(ViewportMetrics.fontScaleKey, "fontScale")
    XCTAssertEqual(ViewportMetrics.viewportWidthKey, "viewportWidth")

    let props = ViewportMetrics.globalProps(fontScale: 1.35, width: 402)
    XCTAssertEqual(props.count, 2)
    XCTAssertEqual(props["fontScale"], 1.35)
    XCTAssertEqual(props["viewportWidth"], 402)
  }

  // HI2: 0 · 음수 · NaN · infinity인 쪽의 키는 맵에 없고 다른 쪽은 남는다.
  func testHI2InvalidValuesAreOmittedWhileTheOtherKeyStays() {
    for invalid in [CGFloat(0), -1, CGFloat.nan, CGFloat.infinity] {
      let badScale = ViewportMetrics.globalProps(fontScale: invalid, width: 402)
      XCTAssertNil(badScale["fontScale"])
      XCTAssertEqual(badScale["viewportWidth"], 402)
      XCTAssertEqual(badScale.count, 1)

      let badWidth = ViewportMetrics.globalProps(fontScale: 1.35, width: invalid)
      XCTAssertNil(badWidth["viewportWidth"])
      XCTAssertEqual(badWidth["fontScale"], 1.35)
      XCTAssertEqual(badWidth.count, 1)
    }

    XCTAssertTrue(ViewportMetrics.globalProps(fontScale: 0, width: -1).isEmpty)
  }
}

/// `FontScale.capped`의 순수 부분을 잰다(HI3 · HI4). 시스템 값을 읽는 `current`는 시뮬레이터 접근성 크기를 바꿔 보는
/// e2e의 몫이다.
final class FontScaleTests: XCTestCase {
  // HI3: 상한(2.0) 이하는 그대로, 넘으면 2.0이다 — iOS 접근성 최대(약 3.1배)도 Android 시스템 최대(2.0)와 같은 자리에 선다.
  func testHI3ScaleAboveTheMaximumIsCappedAtTwo() {
    XCTAssertEqual(FontScale.maximum, 2.0)
    for scale in [CGFloat(0.82), 1, 1.35, 1.94, 2] {
      XCTAssertEqual(FontScale.capped(scale), scale)
    }
    for scale in [CGFloat(2.35), 2.76, 3.12] {
      XCTAssertEqual(FontScale.capped(scale), 2)
    }
  }

  // HI4: 못 읽은 값(0 · 음수 · NaN · infinity)은 기본 배율 1이다 — 코어에 0이나 NaN을 넘기지 않는다.
  func testHI4InvalidScaleFallsBackToOne() {
    for invalid in [CGFloat(0), -1, CGFloat.nan, CGFloat.infinity] {
      XCTAssertEqual(FontScale.capped(invalid), 1)
    }
  }
}
