# 롤플레이 Next 채움 — 01

## 실행 조건

- 측정 일시: 2026-11-30T22:45:00+09:00
- 상태: 미측정 — 런타임 성능(Rendering · Memory · Trace)은 수집하지 않았다. 번들 크기만 확인한 기록이다
- 기능 브랜치: `feat/roleplay-next-fill`
- 대상 commit: `a19cbf92`
- 비교 기준 commit: `7c04175a`(main)
- 기기: 없음(번들 산출물만)
- OS: 해당 없음
- Lynx SDK: 4.0.1
- 빌드: `pnpm build`(출시와 같음, `.env.local` 없음)
- 실행 회차: 01

## 시나리오

- 두 commit에서 `pnpm build` 뒤 `pnpm size:check`로 `main.lynx.bundle` · `packages/ui-lynx/dist` 크기를 잰다.
- 하지 않은 것: 기기 실행, 채움 애니메이션(2초 `scaleX`)의 프레임 · 렌더 비용 측정.

## 이 변경이 무엇을 건드렸나

- 롤플레이 대화의 정답 패널 Next 버튼만 — 맞힌 뒤 저절로 넘김을 기다리는 동안 채움 요소 하나(`roleplay-next-fill`)가 선다.
- 공용 `Button`에 `underlay` 층(있을 때만 요소 하나 더). 다른 화면의 버튼은 이 속성을 쓰지 않아 요소 · 클래스가 그대로다.
- 애니메이션: 채움 하나의 `transform: scaleX(0 → 1)` 2초 한 번(`forwards`). 반복 없음. 움직임 줄이기면 애니메이션 없이 옅은 채움.
- 넘김 타이머 · 소리 · 상태 흐름은 바뀌지 않았다(`pending` 값을 하나 더 내보낼 뿐).

## 분석 결과

```text
                        main(7c04175a)   이 브랜치        차이
main.lynx.bundle        5,755,628 B      5,758,217 B      +2,589 B
packages/ui-lynx/dist   585.6 kB         587.2 kB         +1.6 kB
천장(main.lynx.bundle)  6,220,000 B
```

## 해석

- 번들 증가(약 2.6 kB)는 채움 컴포넌트 · CSS · `Button` 층 코드다. 천장 안이다.
- 측정 한계: 기기에서 돌리지 않아 채움 애니메이션의 렌더 비용은 판정할 수 없다. `transform`만 움직이므로 레이아웃을 다시 하지 않는 경로로 본다(추정).

## 결론과 후속

- 미측정이며 이 기록은 성능 판정이 아니다.
- 후속: 기기 확인(`docs/e2e/roleplay-speak-panel.md` RSP7) 때 iOS · Android에서 채움이 2초에 차는지와 라벨 대비를 함께 본다.

## 개인정보 점검

- [x] 보고서에 로컬 절대 경로가 없습니다.
- [x] 화면 캡처나 사용자 입력값(계정 · 토큰 · 서명 키)을 싣지 않았습니다.
- [x] 미측정 기록을 기준선이나 성능 판정으로 표현하지 않았습니다.
