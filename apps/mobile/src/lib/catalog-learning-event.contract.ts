// 카탈로그 학습(레슨 · 최종 테스트) 측정 이벤트의 타입 전용 계약입니다.
// 이벤트는 `EpisodeIntroEventSink`로 나갑니다 — 수는 10진 문자열입니다(ADR-0029).

import type { AssessmentVerdict } from "../screens/assessment/assessment";
import type { ItemAnswerOutcome, ItemSkipReason, ScoredItemType } from "./item-answer";
import type { LearningDensity } from "./learning-density";
import type { ListenPace } from "./listen-pace";
import type { MicPermissionEvent } from "./mic-permission-event.contract";
import type { ListenItemResult, ListenItemType } from "./question-audio";
import type { SpokenGrade } from "./speaking-judge";
import type { SpeechFallback, SpeechKoreanPack } from "./speech-recognition-types";

/**
 * 레슨 실행 속성입니다(ADR-0223 D1) — 시작 · 문항 · 끝 이벤트를 한 번의 실행으로 묶고 재실행을 가릅니다.
 * `lessonRunId`는 레슨을 열 때마다 새로 만드는 무작위 문자열, `runNumber`는 이 기기에서 그 유닛을 연 번호(10진 문자열, 첫 실행 "1")입니다.
 */
export type LessonRunProperties = {
  readonly lessonRunId?: string;
  readonly runNumber?: string;
};

export type CatalogUnitRole = "lesson" | "final";

/** 맵이 아닌 곳에서 연 시작입니다 — 결과 화면의 「다음 학습」(`result`). 맵에서 열면 싣지 않습니다. */
export type CatalogStartSource = "result";

export type EpisodeLessonStartedEvent = {
  readonly name: "episode_lesson_started";
  readonly episodeId: string;
  readonly unitKey: string;
  readonly unitRole: CatalogUnitRole;
  /** 채점 문항 수입니다. */
  readonly questionCount: string;
  /** 표시 문항 수입니다(채점 문항 + 단어 카드). */
  readonly shownItemCount: string;
  readonly skippedItemCount: string;
  /** 결과 화면의 「다음 학습」으로 열었으면 `result`입니다. 맵에서 열면 키가 없습니다. */
  readonly startSource?: CatalogStartSource;
} & LessonRunProperties;

export type EpisodeLessonFinishedEvent = {
  readonly name: "episode_lesson_finished";
  readonly episodeId: string;
  readonly unitKey: string;
  readonly unitRole: CatalogUnitRole;
  readonly verdict: AssessmentVerdict;
  readonly correctCount: string;
  readonly questionCount: string;
  /** 그 레슨에서 말하기를 건너뛴 문항 수입니다(읽기의 불가 Skip + 낱말의 Skip). 최종 테스트 · 0개 경로는 "0". */
  readonly skippedCount: string;
} & LessonRunProperties;

export type EpisodeFinalPassedEvent = {
  readonly name: "episode_final_passed";
  readonly episodeId: string;
  readonly correctCount: string;
  readonly turnCount: string;
};

export type EpisodeListenItemAnsweredEvent = {
  readonly name: "episode_listen_item_answered";
  readonly episodeId: string;
  readonly unitKey: string;
  readonly itemId: string;
  readonly itemType: ListenItemType;
  readonly result: ListenItemResult;
  /** 판정 순간의 속도입니다. */
  readonly pace: ListenPace;
  /** 이 문항에서 「천천히」를 켰는가입니다. */
  readonly slowTurnedOn: boolean;
  /** 1.0일 때 누른 다시 듣기 수입니다(10진 문자열). */
  readonly replayCount: string;
  /** 「천천히」일 때 누른 다시 듣기 수입니다(10진 문자열). 배율은 2026-11-24에 0.85 → 0.7 — 전후 비교는 앱 버전으로 나눕니다. */
  readonly slowReplayCount: string;
};

/** 채점 문항이 처음 판정되는 순간 문항당 한 번 나는 이벤트입니다(유형별 정답률 · 밀도별 비교). */
export type EpisodeItemAnsweredEvent = {
  readonly name: "episode_item_answered";
  readonly episodeId: string;
  readonly unitKey: string;
  readonly itemId: string;
  readonly itemType: ScoredItemType;
  readonly result: ItemAnswerOutcome;
  readonly density: LearningDensity;
  /** 그 에피소드 판의 버전입니다(카탈로그 항목의 `version`). */
  readonly contentVersion?: string;
  /** 판의 출처 — 앱 내장 또는 버킷에서 받은 판입니다. */
  readonly contentSource?: "bundled" | "remote";
  /** 원격 판을 받은 매니페스트의 `min_client_level`(10진 문자열)입니다. 내장판은 싣지 않습니다. */
  readonly contentLevel?: string;
  /** 처음 판정 때 고른 글자입니다(보기형 · 타일형만). */
  readonly selectedAnswer?: string;
  /** 건너뛴 까닭입니다(`result: skipped`일 때만). */
  readonly skipReason?: ItemSkipReason;
  /** 판정 전에 쓴 힌트입니다 — `listen`(정답 듣기) · `show`(정답 보기). 안 썼으면 없습니다(ADR-0153). */
  readonly hintUsed?: "listen" | "show";
  /** 말하기 문항: 발음 등급 — `perfect` · `close`(맞음, 모범 답안) · `incorrect`(ADR-0201). 판정이 났을 때만입니다. */
  readonly grade?: SpokenGrade;
  /** 말하기 문항: 인식기 오류 코드(10진 문자열, 오류 없음은 `"0"`). 인식기가 결과를 올렸을 때만입니다. */
  readonly speechErrorCode?: string;
  /** 말하기 문항: 네트워크 인식기로 되돌아갔는가 — `none` · `pack-missing` · `on-device-error`. */
  readonly speechFallback?: SpeechFallback;
  /** 말하기 문항: 그 세션이 본 기기 안 한국어 팩 상태입니다. */
  readonly speechKoreanPack?: SpeechKoreanPack;
  /** 이 문항의 정답이 이 기기에서 전에 화면에 나온 적이 있는가 — 앞선 판정(맞힘 · 오답 뒤 정답 공개) 또는 정답 보기 힌트(ADR-0223 D1). */
  readonly answerSeenBefore?: boolean;
} & LessonRunProperties;

/** 이야기 컷이 서는 자리입니다(`CatalogCutStage`와 같은 값). */
export type ReplayStoryStage = "prologue" | "epilogue" | "interlude";

/**
 * 지나간 한국어 문장을 스피커로 다시 들은 순간 한 번 나는 이벤트입니다(ADR-0189). 회색(소리 없음) 단추는 눌리지 않아 나지 않습니다.
 * 이야기 컷은 `stage`, 레슨 판정 뒤 정답 문장은 `unitKey`를 싣습니다.
 */
export type SentenceAudioReplayedEvent = {
  readonly name: "sentence_audio_replayed";
  readonly episodeId: string;
  readonly surface: "story_cut" | "lesson_answer";
  readonly stage?: ReplayStoryStage;
  readonly unitKey?: string;
};

/** 단어 고르기 · 조립 칩을 눌러 그 낱말 소리가 난 순간 한 번 나는 이벤트입니다(ADR-0189). 소리가 없는 칩은 나지 않습니다. */
export type ChoiceChipSoundPlayedEvent = {
  readonly name: "choice_chip_sound_played";
  readonly episodeId: string;
  readonly unitKey: string;
  readonly surface: "word_choice" | "sentence_order";
};

export type CatalogLearningEvent =
  | EpisodeLessonStartedEvent
  | EpisodeLessonFinishedEvent
  | EpisodeFinalPassedEvent
  | EpisodeListenItemAnsweredEvent
  | EpisodeItemAnsweredEvent
  | SentenceAudioReplayedEvent
  | ChoiceChipSoundPlayedEvent
  | MicPermissionEvent;
