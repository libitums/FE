import CoreGraphics
import XCTest

@testable import Host

/// `EdgeSwipeBack`의 판정(ES-H1 ~ ES-H4)을 잰다. 제스처가 실제로 서는지 · JS가 무엇을 닫는지는 시뮬레이터 확인과
/// `App.edge-swipe-back.integration.test.tsx`의 몫이다.
final class EdgeSwipeBackTests: XCTestCase {
  // ES-H1: 이벤트 이름은 JS(`lib/system-back.ts`의 `edgeSwipeBackEventName`)와 같다.
  func testESH1EventNameMatchesTheJsListener() {
    XCTAssertEqual(EdgeSwipeBack.eventName, "edgeSwipeBack")
  }

  // ES-H2: 80pt 이상 끌고 놓으면 속도와 무관하게 뒤로 간다(천천히 끌고 멈춘 뒤 놓기 포함).
  func testESH2LongDragGoesBack() {
    XCTAssertTrue(EdgeSwipeBack.shouldGoBack(translationX: 80, velocityX: 0))
    XCTAssertTrue(EdgeSwipeBack.shouldGoBack(translationX: 200, velocityX: -50))
    XCTAssertFalse(EdgeSwipeBack.shouldGoBack(translationX: 79, velocityX: 0))
  }

  // ES-H3: 짧은 끌기는 빠르게 튕길 때만 뒤로 간다 — 24pt 미만은 튕겨도 아니다.
  func testESH3ShortFlickGoesBackOnlyWhenFast() {
    XCTAssertTrue(EdgeSwipeBack.shouldGoBack(translationX: 30, velocityX: 600))
    XCTAssertFalse(EdgeSwipeBack.shouldGoBack(translationX: 30, velocityX: 599))
    XCTAssertFalse(EdgeSwipeBack.shouldGoBack(translationX: 23, velocityX: 2000))
  }

  // ES-H4: 왼쪽으로 빠르게 되돌리며 놓으면 · 유한하지 않은 값이면 취소다.
  func testESH4ReverseFlickAndInvalidValuesCancel() {
    XCTAssertFalse(EdgeSwipeBack.shouldGoBack(translationX: 150, velocityX: -600))
    XCTAssertFalse(EdgeSwipeBack.shouldGoBack(translationX: .nan, velocityX: 0))
    XCTAssertFalse(EdgeSwipeBack.shouldGoBack(translationX: 150, velocityX: .infinity))
  }

  // ES-H5: 왼쪽 20pt 띠에서 시작한 터치만 받는다.
  func testESH5OnlyTouchesStartingInTheEdgeStrip() {
    XCTAssertTrue(EdgeSwipeBack.startsAtEdge(x: 0))
    XCTAssertTrue(EdgeSwipeBack.startsAtEdge(x: 20))
    XCTAssertFalse(EdgeSwipeBack.startsAtEdge(x: 21))
    XCTAssertFalse(EdgeSwipeBack.startsAtEdge(x: -1))
    XCTAssertFalse(EdgeSwipeBack.startsAtEdge(x: .nan))
  }

  // ES-H6: 오른쪽으로, 세로보다 가로로 더 빠를 때만 선다.
  func testESH6BeginsOnlyOnRightwardHorizontalMotion() {
    XCTAssertTrue(EdgeSwipeBack.beginsRightward(velocityX: 300, velocityY: 100))
    XCTAssertFalse(EdgeSwipeBack.beginsRightward(velocityX: 100, velocityY: -300))
    XCTAssertFalse(EdgeSwipeBack.beginsRightward(velocityX: -300, velocityY: 0))
    XCTAssertFalse(EdgeSwipeBack.beginsRightward(velocityX: .nan, velocityY: 0))
  }
}
