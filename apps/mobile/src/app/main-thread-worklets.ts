// 메인 스레드 함수(worklet)를 가진 모듈을 메인 스레드 번들에 닿게 합니다(ADR-0149 「줄인 기록」 2).
//
// 메인 스레드는 첫 프레임만 그려(`first-frame-session.tsx`) 화면 모듈을 import하지 않습니다. 그리기 틀은 빌드가 빠진 것을
// 모아 넣지만, 공유 import를 닫아 쥔 worklet은 옮겨 넣지 못해 빌드가 멈춥니다(「The main thread lacks the worklet
// definition(s)」). 그래서 worklet을 가진 모듈만 여기서 부수 효과로 부릅니다 — 새 `"main thread"` 함수를 둔 모듈이
// 생기면 빌드가 같은 오류로 알려 주고, 그 모듈을 여기 더합니다.

import "../screens/journey-map/use-map-glide";
import "../screens/messenger-chat/use-story-cube";
