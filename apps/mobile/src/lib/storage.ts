// 영속 저장소 접점입니다. 호스트 앱의 네이티브 모듈 하나(`StorageModule`)를
// 감쌉니다(ADR-0012 D2). 접점은 모듈마다 파일 하나입니다(ADR-0017 D3) — 호스트에
// 등록된 모듈 목록은 `docs/adr/README.md`의 **호스트 모듈 표**에 있습니다.
//
// Lynx 자체에는 영속 저장소 API가 없습니다. `setSessionStorage` 계열이 전부이고
// 앱 재시작 후 남는지가 문서화돼 있지 않습니다.
//
// 로그인 토큰을 저장합니다(ADR-0007 D1). 화면 상태·서버 응답 캐시는 두지 않습니다.
// 예외는 미전송 분석 이벤트(`analytics.queue`, ADR-0029 D12)와 사용자별 미전송 학습 진행
// (`libitum.progress.pending.<userId>`, ADR-0035 D3)과 학습 날짜
// (`libitum.learning-days.pending.<userId>`, ADR-0035 D6)입니다. 서버 확인 뒤 지웁니다.
// 마지막으로 서버가 확인한 학습 진행(`libitum.progress.cached.<userId>`, ADR-0062)은 이 규칙의 예외입니다 -
// 확인 뒤에도 남겨 켠 직후 응답 전에 맵을 채웁니다. 로그아웃에 남고 계정 삭제 성공에 지웁니다.
// 학습자 프로필(이름 · 나라)의 새 예외 둘: 사용자별 칸(`libitum.learner-profile.<userId>`, 확인된 값도 둡니다 -
// 부팅 직후 내려받기 전에도 문장이 채워져야 하고 서버 표가 없는 상태에서도 동작해야 합니다)과 로그인 전 손님 칸
// (`libitum.learner-profile.guest`, 로그인 뒤 첫 동기화가 사용자별 칸으로 옮기며 지웁니다). 사용자별 칸은
// 로그아웃에 남고 계정 삭제 성공에 지웁니다. 이름과 나라는 개인정보라 분석 · 로그로 내보내지 않습니다.
// 비회원 진입(ADR-0111)의 셋: 표식 `libitum.auth.guest`(로그인 성공 · 로그아웃 · 계정 삭제에 지웁니다)과
// 비회원 미전송 칸 `libitum.progress.pending.guest` · `libitum.learning-days.pending.guest`(위 사용자별 칸의 id 자리에
// `guest` — 로그인 때 그 사용자의 미전송 칸으로 옮기며 지웁니다). 서버로는 로그인 뒤에만 갑니다.
// 기기 범위로 남는 예외는 아홉(과 아래 분석 둘)입니다. 서버로 가지 않고 로그아웃·계정 삭제에서도 지우지 않습니다.
// - `libitum.ui.language` — UI 언어(ADR-0031 D4, 지우지 않는 근거는 ADR-0032)
// - `libitum.episode-survey.done` — 설문을 답했거나 건너뛴 에피소드 목록(ADR-0036)
// - `libitum.app-review.requested` — 스토어 평점 창을 요청한 기록, 설치당 한 번(ADR-0036 D4)
// - `libitum.catalog-update-notice` — 끝낸 에피소드 업데이트 안내의 마지막으로 본 에피소드 버전 · 「다시 보지 않기」(ADR-0089)
// - `libitum.session-option.show-choice-romanization` — 보기 로마자 표시 설정, `"on"` | `"off"`(ADR-0108 D3)
// - `libitum.session-option.vibration` — 판정 진동 설정, `"on"` | `"off"`(ADR-0109 D4)
// - `libitum.messenger.free-turns` — 그날 쓴 무료 메시지 수 · T3 판 표시 기록(ADR-0117 D7)
// - `libitum.messenger.unlocked` — 옛 해금 기록(기기 하나짜리). 처음 읽는 계정이 받고 지운다(ADR-0117 D7 개정)
// - `libitum.messenger.unlocked-by-account` — 해금한 메신저 인물 id 목록, 계정마다(ADR-0117 D7 개정 2026-11-17)
// - `libitum.analytics.first-open-day` · `libitum.analytics.milestones` — 기기 첫 실행일 · 낸 첫 경험 마일스톤(ADR-0029 「D3 목적 구분」)
// - `libitum.analytics.device-id` — 강제 업데이트 화면을 사용자 ID 없는 기기에서 식별하는 기기 분석 ID(ADR-0086 D6 개정 2026-11-30)
// - `libitum.letters` — Letters를 연 기록 · Letters 추천을 본 횟수 · 마지막 본 날 · Keep going 횟수(ADR-0169 D5)
// 메신저 방마다 본 마지막 인물 메시지(ADR-0213 개정)는 `libitum.messenger.last-seen`에 계정마다 — 서버로 가지 않고 로그아웃 ·
// 계정 삭제에 그 계정 것만 지웁니다.
// 안내 기록 넷(메신저 `libitum.messenger.guide-seen` · `keyboard-guide-seen` · `tab-visited`, 학습 문항
// `libitum.learning-item-guides.seen`)은 2026-11-27부터 계정마다 `<키>.<userId>`, 비회원은 `<키>.guest`(로그인 때 계정 칸으로
// 합치며 지움) — 서버로 가지 않고 로그아웃에 남으며 계정 삭제에 그 계정 칸을 지웁니다. 앞부분만 있는 옛 기기 키는 처음 읽는
// 사람이 물려받고 지웁니다(ADR-0032 · ADR-0139 · ADR-0054 개정).
// 단어장(ADR-0169 D4)은 계정마다 `libitum.wordbook.<userId>`, 비회원은 `libitum.wordbook.guest`(로그인 때 계정 칸으로 합치며 지움) —
// 서버로 가지 않고 로그아웃에 남으며 계정 삭제 성공에 지웁니다.
// 가입 중 표식 `libitum.entry.signup-pending`(ADR-0059 적용 기록 2026-11-28)은 가입 흐름을 시작한 계정 id 하나 — ④ 출생 연도를
// 저장하거나 기존 회원으로 들어서면 지웁니다. 서버로 가지 않습니다.

/** 호스트가 `StorageModule`이라는 이름으로 등록합니다. */
interface StorageModule {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

// `NativeModules`는 `[key: string]: any`라 오타가 런타임까지 갑니다.
// 이 캐스트(`NativeModules as Record<string, unknown>`)가 그것을 막는 유일한
// 자리입니다.
//
// `typeof NativeModules === "undefined"`는 전역이 **없을 때**만 막습니다. `typeof null`은
// `"object"`라 전역 자체가 `null`이면 이 가드를 통과하고, 바로 아래의 색인 접근
// (`NativeModules["…"]`)에서 TypeError가 납니다. 아래 `NativeModules === null` 줄이 그
// 사각을 막습니다.
//
// **이 방어의 근거는 관찰이 아닙니다.** 전역이 `null`로 세팅되는 경로는 확인되지
// 않았습니다 — `@lynx-js/types@4.1.0`의 `declare global { var NativeModules: INativeModules }`
// 선언에 `null`이 없고, `apps/**`에 `NativeModules =` 대입이 0건이며, iOS Pod 네이티브
// 소스가 벤더링돼 있지 않아 실제 등록 코드를 확인할 수 없습니다. 이 줄이 있는 이유는
// 관찰이 아니라 **위 가드가 자기가 막는다고 주장하는 값(전역이 없거나 비정상인 경우)의
// 부분집합만 실제로 막는다는 논리적 사실**입니다 — `typeof` 가드는 "없음"만 잡고
// "있는데 `null`"은 놓칩니다.
//
// 아래 `module ?? undefined`(모듈 값의 `null` 정규화)는 Pod 소스와
// 실기 관찰로 근거가 섰습니다. 이 줄은 그렇지 않습니다 — 같은 파일 안에서 근거의
// 종류가 갈립니다.
function nativeModule(): StorageModule | undefined {
  if (typeof NativeModules === "undefined") {
    return undefined;
  }
  if (NativeModules === null) {
    return undefined;
  }
  const module = (NativeModules as Record<string, unknown>)["StorageModule"] as
    | StorageModule
    | undefined;
  // registerModule이 아직 안 끝났을 때는 `undefined`가 아니라 `null`이 관찰됩니다.
  // 캐스팅만 믿으면 이 축이 새나가므로 여기서 `undefined`로 정규화합니다.
  return module ?? undefined;
}

/** 호스트 앱이 아닌 곳(Explorer·테스트)에서는 저장소가 없습니다. */
export function isStorageAvailable(): boolean {
  return nativeModule() !== undefined;
}

/** 없는 키는 `null`을 돌려줍니다. 저장소가 없어도 `null`입니다. */
export function getItem(key: string): string | null {
  return nativeModule()?.get(key) ?? null;
}

export function setItem(key: string, value: string): void {
  nativeModule()?.set(key, value);
}

export function removeItem(key: string): void {
  nativeModule()?.remove(key);
}
