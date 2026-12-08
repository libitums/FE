# 레슨 실행 · 이야기 체류 분석 속성 — 미측정 — 01

## 실행 조건

- 상태: 미측정 — 렌더링 · 메모리 · 프레임 캡처를 돌리지 않았습니다.
- 기능 PR: 학습 · 이야기 분석 이벤트에 `lessonRunId` · `runNumber` · `answerSeenBefore` · `characterId` · `cutCount` · `elapsedSeconds`를 덧싣고,
  식별 `$set`에 `uiLanguage`를 싣는다(ADR-0223).
- 대상 commit: `main` 위의 `hyesungKomet/analytics-lesson-run-story-cut`
- 기기: 측정 기기 없음 — vitest · 빌드만
- OS: 해당 없음
- Lynx SDK: 4.0.1
- 빌드: `pnpm --filter @libitums/mobile build`(CI 설정, `.env.local` 없음), 판정은 `pnpm size:check`
- 측정 일시: 2026-12-09

## 시나리오

- 번들 크기: CI 설정 빌드 `main.lynx.bundle` 6,038.5 kB(천장 6,220.0 kB 통과).
- 런타임: 미측정. 화면 컴포넌트 · 렌더 경로는 바뀌지 않았다.

## 이 변경이 무엇을 건드렸나

- `learning-run-events.ts` — 진입점 sink 감싸개. 학습 이벤트가 나갈 때 열린 실행 하나와 이야기 시작 시각 몇 개를 메모리에 들고, 실행 시작 · 문항 판정
  때 기기 저장소에 작은 JSON 두 개(유닛별 실행 수, 정답을 본 문항 열쇠 최근 4,000개)를 쓴다(background 스레드).
- `catalog-story-wiring.ts` · `catalog-cover-wiring.ts` — 이야기 결정 이벤트 때 콘텐츠에서 컷 수를 센다. 표지는 표지 모델을 한 번 더 만든다.
- `posthog-client.ts` — 식별 때 저장된 UI 언어를 한 번 읽는다.

## 분석 결과

렌더링 · 메모리 값은 **없습니다** — 재지 않았습니다.

## 해석

- 이 기록은 성능 판정이 아닙니다. 문항 판정마다 저장소 쓰기가 하나 늘고(열쇠 목록 JSON), 표지 결정 때 표지 모델을 다시 만듭니다. 사용자당 하루 수십 번이라
  비용이 작다고 보지만, 재지 않아 수치로 말할 수 없습니다.

## 결론과 후속

- 미측정입니다.
- 후속: 정답을 본 문항 열쇠 JSON이 4,000개 가까이 찼을 때 저장 시간을 저사양 Android에서 한 번 잰다.

## 개인정보 점검

- [x] 보고서에 로컬 절대 경로가 없습니다.
- [x] 화면 캡처나 사용자 입력값(계정 · 토큰 · 서명 키)을 싣지 않았습니다.
- [x] 미측정 기록을 기준선이나 성능 판정으로 표현하지 않았습니다.
