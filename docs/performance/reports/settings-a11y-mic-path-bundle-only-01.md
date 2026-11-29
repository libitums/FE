# 스크린리더 flatten · Android 마이크 거부 안내 — 번들만 — 01

## 실행 조건

- 상태: 미측정 — 번들만. 렌더링 · 메모리 · 네트워크 캡처를 돌리지 않았다.
- 기능 변경 PR: 대화 순서 문항 말풍선 · 조각, 채팅 목록 줄, 음절 타일 · 칸 줄을 `flatten={false}`로 두어 Android 접근성 트리에 남긴다(QA F7-1 · F6-5 · F4-7). Android 마이크 거부 시트 본문이 앱 정보에서 누를 길(Permissions → Microphone)을 적는다(QA F5-5).
- 대상 commit: 이 보고서와 같은 PR의 브랜치 HEAD
- 기기: 측정 기기 없음(번들 크기만)
- OS: 해당 없음(번들 산출물)
- Lynx SDK: 4.0.1
- 빌드: `rspeedy build` 산출 `apps/mobile/dist/main.lynx.bundle`(`.env.local` 없이 — CI와 같은 조건), 판정은 `devtools/bundle-size/check.mjs`
- 측정 일시: 2026-11-29

## 시나리오

- 번들 크기: 이 변경과 기준(`a858159c`)을 같은 설정으로 빌드해 견줬다.
- 런타임: `flatten={false}`는 해당 view마다 Android 네이티브 뷰 하나를 따로 만든다 — 한 화면에 많아야 십여 개(문항 조각 · 목록 줄)다. 시트 문구는 문자열 하나를 고른다. 새 요청 · 타이머 · 애니메이션은 없다. 기기에서 성능을 재지 않았다.

## 이 변경이 무엇을 건드렸나

- `ChatListRow` · `SentenceOrderChip` · `SentenceOrderDialogue` · `SentenceOrderDialogueChip` · `SyllableTile` · `SyllableBuildWord`의 속성 하나씩.
- `MicPermissionSheet`와 `ui-copy-mic-permission.ts`(8개 언어 문구 하나씩).
- 의존성 · 미디어는 없다.

## 분석 결과

| 번들 | 크기 |
| --- | ---: |
| 기준 `a858159c` — `.env.local` 없음 | 5,732,913 B |
| 이 변경 — `.env.local` 없음 | 5,734,711 B(+1,798 B) |
| 천장 | 6,220,000 B |

## 제한 사항

- 번들만 쟀고 렌더 · 메모리 · 네트워크는 미측정이다 — 이 수치는 성능 판정의 근거가 아니다.
- 시뮬레이터 · 에뮬레이터 확인은 동작 확인이지 성능 측정이 아니다.

## 결론과 후속

- 미측정이며 이 기록은 성능 판정이 아니다.

## 개인정보 점검

- [x] 보고서에 로컬 절대 경로가 없습니다.
- [x] 화면 캡처나 사용자 입력값(계정 · 토큰 · 서명 키)을 싣지 않았습니다.
- [x] 미측정 기록을 기준선이나 성능 판정으로 표현하지 않았습니다.
