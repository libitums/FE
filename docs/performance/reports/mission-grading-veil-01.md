# 롤플레이 미션 채점 상자 세로 늘어남 고침 — 01

## 실행 조건

- 측정 일시: 2026-11-30T09:30:00+09:00
- 상태: 미측정 — 런타임 성능(Rendering · Memory · Trace)은 수집하지 않았다. CSS 한 줄 변경의 기기 화면 확인 기록이다
- 기능 브랜치: `fix/mission-grading-veil-column`
- 대상 commit: `a7b879f9`
- 비교 기준 commit: `326d0974`(main)
- 기기: iPhone(테스터 빌드, `ROLEPLAY_MISSION_BUILD=server`, Release)
- OS: iOS
- Lynx SDK: 4.0.1
- 빌드: `ROLEPLAY_MISSION_BUILD=server pnpm bundle:host` → xcodebuild Release
- 실행 회차: 01

## 시나리오

- 미션 한 판을 끝내 채점 막(「Mission complete!」 · 채점 중)이 뜨는 순간을 기기에서 본다.
- 하지 않은 것: 렌더 · 메모리 측정, 번들 크기 비교(CSS 속성 한 줄).

## 이 변경이 무엇을 건드렸나

- `.mission-grading-veil`에 `flex-direction: column` 한 줄. 미션 대화 화면의 채점 막만 — 미션 입구 뒤라 출시 빌드에는 들어가지 않는다(ADR-0193).
- 애니메이션 · 문구 · 동작 변화 없음.

## 분석 결과

```text
고치기 전   상자가 화면 위아래를 채우도록 세로로 늘어남(기기 확인)
고친 뒤     상자가 좌우 여백 안에서 가로로 늘고 세로 가운데에 놓임(기기 확인)
```

## 해석

- 배치 축만 바뀌어 레이아웃 계산량은 같다. 실행 경로 변화 없음.
- 측정 한계: 런타임 수치는 수집하지 않았다.
