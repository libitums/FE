// UI 문구표의 구획 타입입니다. 타입만 둡니다 — 값(영어 표)과 조회는 `ui-copy-en*.ts` ·
// `ui-copy.ts`가 집니다. 뿌리 타입 `UiCopy`는 `ui-copy.contract.ts`에 있습니다.
//
// 화면이 짓는 UI 문구만 두며, 콘텐츠 데이터는 각 콘텐츠 곁에 둡니다.
//
// **키 union** — `lib/` 밖(화면 · 앱)이 소유한 union은 import하지 않고 같은 멤버를 여기
// 적습니다(`lib/`는 `screens/` · `app/`을 import하지 않습니다 — ADR-0003). 소비자가
// `copy.x[key]`로 색인하므로 소유자 쪽 union이 늘면 그 자리에서 TS 오류로 섭니다. 설정 이동 항목
// (`SettingsNavTarget`)만 타입으로 import합니다(`ui-copy-settings.contract.ts`) — 항목이 늘면 문구 행이 따라오게 하려는 것입니다.

import type { StreakRewardCopy } from "./ui-copy-streak-reward";
import type { PurchaseWaitCopy } from "./ui-copy-purchase-wait.contract";
import type { LearningActivityForm } from "./learning-form";
import type {
  LearningReviewCopy,
  LessonCompleteReviewCopy,
  LessonGradeName,
} from "./ui-copy-review.contract";
import type { AnswerResult } from "./answer-result";
import type { SpecialUnitEntrySource } from "./special-unit-entry-source";

/** 여러 화면이 같은 뜻으로 쓰는 낱말입니다. */
export type CommonCopy = {
  /** 특별 유닛 · 학습의 나가기 — 진입 출처가 목적지를 정합니다(ADR-0007 D6). */
  readonly exitTo: Readonly<Record<SpecialUnitEntrySource, string>>;
  readonly backToSettings: string;
  /** 진입 흐름 화면들의 좌상단 뒤로 버튼(「뒤로」) */
  readonly back: string;
  /** 보이는 판정 라벨입니다. */
  readonly answerResult: Readonly<Record<AnswerResult, string>>;
  /** 이름 뒤에 쉼표로 붙는 판정 접미 낱말입니다(소문자). */
  readonly answerResultSuffix: Readonly<Record<AnswerResult, string>>;
  /** 오답 뒤 드러난 정답 보기 이름 뒤에 쉼표로 붙는 낱말입니다(소문자, D1-C). */
  readonly correctAnswerSuffix: string;
  /** 채점 직후 능동 낭독입니다. */
  readonly resultAnnouncement: (result: AnswerResult) => string;
  readonly allQuestionsDone: string;
  readonly seeResults: string;
  /** 「다음」 */
  readonly next: string;
  /** 「다음으로」 */
  readonly continue: string;
  /** 답을 맞춰 보는 동작(「확인」 · 「확인하기」) */
  readonly check: string;
  /** 안내 대화상자를 닫는 동작(「확인」) */
  readonly ok: string;
  readonly close: string;
  readonly skip: string;
  /** 음성 인식이 듣는 중 */
  readonly listening: string;
  readonly send: string;
  readonly sendWithText: (text: string) => string;
  /** 자기 자신 화자 */
  readonly me: string;
  readonly delete: string;
  /** 「처음부터 보기」 */
  readonly startOver: string;
  /** 보조기술이 밑줄 대신 읽는 빈칸 */
  readonly blank: string;
  /** `${label}, selected` */
  readonly selected: (label: string) => string;
  /** `${label}, locked` */
  readonly locked: (label: string) => string;
  /** 「N단계」 순번 머리 — `Step N · 제목`의 앞부분까지 합칩니다. */
  readonly stepTitle: (ordinal: number, activity: string) => string;
  /** 수 + 단위. 언어마다 복수형이 갈립니다. */
  readonly count: {
    /** 문장 · 접근성 이름 — 영어 `3-day streak` */
    readonly streakDays: (days: number) => string;
    readonly trophies: (count: number) => string;
    readonly coins: (count: number) => string;
  };
};

type ShellTab = "journey" | "roleplay" | "messenger" | "ranking" | "settings"; // 하단 탭 다섯(ADR-0170)
/** 탭 루트의 머리 · 바텀 네비게이션 · 루트 에러 경계입니다. */
export type ShellCopy = {
  readonly tabs: Readonly<Record<ShellTab, string>>;
  /** 하단 탭 NEW 배지(메신저 첫 입장 · 새 친구, 2026-11-13) — 배지 글자와 탭 낭독. */
  readonly tabNew: { readonly badge: string; readonly spoken: string };
  readonly notifications: string;
  readonly errorBoundary: { readonly title: string; readonly retry: string };
};

export type JourneyMapCopy = {
  readonly start: string;
  /** 스텝 말풍선의 `1/4 activities` — 복수는 전체 수 기준 */
  readonly activityCount: (completed: number, total: number) => string;
  /** 진행의 접근성 이름 — `n of N`(보이는 `n/N`은 분수로 읽힌다). */
  readonly activityProgressLabel: (completed: number, total: number) => string;
  /** 띠 설명 줄 — `("Episode 0.", 3)` → `Episode 0, unit 03`. */
  readonly episodeUnitLabel: (episodeLabel: string, unit: number) => string;
  readonly statModal: {
    readonly streakHero: (days: number) => string;
    readonly episodesClearedHero: (count: number) => string;
    readonly slotProgress: (completed: number, total: number) => string;
    /** 큰 숫자 아래 제목과 진행 줄 아래 문장 — 키는 `JourneyStatKind`. */
    readonly kind: Readonly<
      Record<"streak" | "trophy", { readonly title: string; readonly message: string }>
    >;
    /** 닫는 버튼 — 화살표는 디자인 표기대로 라벨 글자(→)입니다. */
    readonly continue: string;
    /** 요일 약칭 일곱 — 인덱스는 `Date#getDay()`와 같습니다(0 = 일). */
    readonly weekdays: readonly [string, string, string, string, string, string, string];
    /** 연속 학습 엽전 보상(ADR-0143) — 꼬리표 · 큰 목표 줄 · 문구 · 보상 카드 · Collect. */
    readonly reward: StreakRewardCopy;
  };
};

/** 학습 껍데기(머리 · 나가기 대화상자)입니다. */
export type LearningShellCopy = {
  readonly exitLesson: string;
  /** 세션 헤더의 학습형 이름표 — 영어는 디자인(Figma 65-14)의 어휘입니다. */
  readonly formLabels: Readonly<Record<LearningActivityForm, string>>;
  /** 세션 헤더의 문항 순번 — 영어 `Question 2 / 11`. */
  readonly progressLabel: (ordinal: number, total: number) => string;
  /** 문화 확인 문항일 때 세션 헤더의 학습형 이름표입니다(다른 낱말 고르기는 `Word choice`). */
  readonly cultureQuizLabel: string;
  readonly completionDescription: string;
  readonly completedQuestions: (count: number) => string;
  readonly completedActivities: (count: number) => string;
  readonly completionStats: { readonly questions: string; readonly activities: string };
  readonly leaveDialog: {
    readonly title: string;
    readonly description: string;
    readonly leave: string;
    readonly stay: string;
  };
  readonly headerNoQuestions: (formLabel: string) => string;
  readonly headerQuestionOf: (formLabel: string, ordinal: number, count: number) => string;
  /** 틀린 문제 다시 풀기(ADR-0058 ⟨2026-10-30⟩)의 세션 헤더 · 칩 · 고침 판입니다. */
  readonly review: LearningReviewCopy;
};

export type ListeningCopy = {
  readonly instruction: string;
  readonly playback: Readonly<Record<"pause" | "resume" | "play", string>>;
  readonly playFromStart: string;
  readonly slow: string;
  readonly playAgain: string;
  readonly stop: string;
};

/** 문화 확인(장면 · 질문 카드)의 지시문과 해설 판 제목입니다. */
export type WordChoiceCultureCopy = {
  readonly sceneInstruction: string;
  readonly feedbackTitle: {
    readonly scene: Readonly<Record<"correct" | "incorrect", string>>;
    readonly question: Readonly<Record<"correct" | "incorrect", string>>;
  };
};

export type WordChoiceCopy = {
  readonly instruction: string;
  readonly culture: WordChoiceCultureCopy;
};

export type { SentenceOrderCopy } from "./sentence-order-copy.contract";

export type { SpeakingCopy } from "./speaking-copy.contract";

export type AssessmentCopy = {
  readonly activity: string;
  readonly verdict: Readonly<Record<"passed" | "failed", string>>;
  readonly itemTitle: (ordinal: number) => string;
  /** 낭독 — 판정 낱말은 문장 안이라 보이는 라벨(`verdict`)과 대소문자가 다를 수 있습니다. */
  readonly announcement: (verdict: "passed" | "failed") => string;
};

export type LessonCompleteCopy = {
  readonly rewardCoins: (count: number) => string;
  readonly grade: (grade: string) => string;
  /** 등급 낱말의 보이는 글자 — 영어는 받은 값 그대로(`AMAZING`). */
  readonly gradeName: (grade: LessonGradeName) => string;
  readonly outcome: Readonly<Record<"passed" | "failed", string>>;
  readonly mistakes: (count: number) => string;
  /** 0이면 빈 문자열 — 없는 수를 읽지 않습니다. 앞 쉼표를 포함합니다. */
  readonly skippedSuffix: (count: number) => string;
  /** 통과 결과 화면의 「다음 학습」 버튼 — 다음이 레슨 · 문화일 때와 최종 테스트일 때. */
  readonly nextLesson: string;
  readonly nextFinal: string;
  /** 최종 테스트를 통과해 에필로그로 이어질 때의 나가는 버튼 — 맵이 아니라 이야기로 갑니다. */
  readonly continueStory: string;
  /** 제목 세 갈래 — 만점 통과 · 만점 아닌 통과 · 미통과(`lessonCompleteTitle`). */
  readonly title: Readonly<Record<"perfect" | "complete" | "failed", string>>;
  /** 실수 수를 세는 부제(대문자 표기) — 0이면 「실수 없음」 문장입니다. */
  readonly subtitle: (mistakeCount: number) => string;
  /** 연속 학습 알약의 보이는 글자 — 영어 `3 Day Streak`. */
  readonly streakLabel: (days: number) => string;
  /** 다이아 보상 카드의 보이는 글자 — 영어 `+ 0 REWARD`. */
  readonly rewardLabel: (count: number) => string;
  /** 미통과에서 같은 유닛을 처음부터 다시 여는 버튼입니다. */
  readonly tryAgain: string;
  /** 미통과 아래 통과 기준 한 줄(QA F1-15 · F4-3) — `To pass, you need 2 of 2 right. You got 1.` */
  readonly passMark: (correct: number, required: number, total: number) => string;
  /** ⟨2026-10-30⟩ 틀린 문제를 다시 풀고 온 결과 화면입니다. */
  readonly review: LessonCompleteReviewCopy;
};

export type EpisodeIntroCopy = {
  readonly guide: {
    readonly map: string;
    readonly continue: string;
  };
  readonly skipDialog: {
    readonly title: string;
    readonly description: string;
    readonly skip: string;
    readonly keepWatching: string;
  };
};

export type MessengerCopy = {
  readonly keyboard: {
    readonly shift: string;
    readonly shiftOn: string;
    readonly backspace: string;
    readonly period: string;
    readonly space: string;
    readonly questionMark: string;
  };
};

export type VisualNovelCopy = {
  readonly sceneProgress: (ordinal: number, total: number) => string;
};

export type RoleplayCopy = {
  readonly title: string;
  readonly form: Readonly<Record<"story", string>>;
  readonly viewAll: string;
  readonly viewAllLabel: (sectionLabel: string) => string;
  readonly plus: string;
  readonly plusTagline: string;
  readonly plusSectionLabel: (sectionLabel: string) => string;
  readonly plusDialogTitle: string;
  readonly lockedSection: (name: string) => string;
  readonly premiumLock: Readonly<Record<"episode" | "payment", string>>;
  readonly premiumNotice: (itemTitle: string) => string;
};

export type NotificationsCopy = {
  readonly title: string;
  readonly emptyTitle: string;
  readonly emptyBody: string;
  readonly deleteLabel: (message: string) => string;
  readonly destination: Readonly<Record<"roleplay-list", string>>;
};

export type { SettingsCopy } from "./ui-copy-settings.contract";

/** 강제 업데이트 화면(진입 `update-required`)의 문구입니다(ADR-0086). */
export type AppUpdateCopy = {
  readonly title: string;
  readonly description: string;
  /** 버튼 — 스토어의 이 앱 페이지를 연다. */
  readonly update: string;
  /** 스토어를 못 열었을 때 버튼 위 문구. */
  readonly failure: string;
};

export type ProfileCopy = {
  readonly notProvided: string;
  readonly learningLanguage: string;
  readonly title: string;
  readonly itemLabel: Readonly<Record<"name" | "email" | "phone" | "learning-language", string>>;
};

/** 엽전 상점의 팩입니다(ADR-0116) — 왼쪽부터 엮음 · 주머니 · 큰 주머니. */
export type CoinPackId = "bundle" | "pouch" | "big";

export type CoinShopCopy = {
  /** 엽전 수의 세 자리 묶음 기호(`formatCoinCount`) — 그 언어의 관례(es · id · vi 「.」, en · ja 「,」). */
  readonly digitSeparator: string;
  readonly title: string;
  readonly subtitle: string;
  /** 보유 카드의 작은 머리말입니다. 카드 낭독은 `balance`입니다. */
  readonly balanceLabel: string;
  /** `display`는 `formatCoinCount`의 결과, 복수형은 `count`가 정합니다. */
  readonly balance: (count: number, display: string) => string;
  readonly pickTitle: string;
  readonly pickCaption: string;
  readonly packName: Readonly<Record<CoinPackId, string>>;
  /** 팩 카드 숫자 옆의 단위입니다(디자인 「COINS」). */
  readonly coinsUnit: string;
  readonly packAmount: (count: number, display: string) => string;
  readonly bonus: (display: string) => string;
  readonly bestValue: string;
  readonly buy: (price: string) => string;
  readonly storeNote: string;
  /** 머리 엽전 칩이 상점을 여는 버튼일 때의 이름입니다. */
  readonly openShop: (count: number) => string;
  readonly notice: { readonly title: string; readonly description: string };
  /** 결제가 실패했을 때(취소 아님) 사기 버튼 아래 한 줄입니다. */
  readonly purchaseFailed: string;
  /** 구매 뒤 서버 확인 대기(ADR-0163) — 위 알약 · 산 팩 줄 · 스켈레톤 칩 이름. */
  readonly purchaseWait: PurchaseWaitCopy;
};

export type { LearningReviewCopy, LessonCompleteReviewCopy } from "./ui-copy-review.contract";
