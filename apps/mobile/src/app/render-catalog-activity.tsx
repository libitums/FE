// 카탈로그 레슨 활동 하나를 그 학습형의 화면으로 옮깁니다. `render-catalog.tsx`가 커서 떼어 둔 것입니다.
// 소리가 있는 일곱 학습형은 활동마다 한 번 지은 `LessonAudio`(속도 · 자동 재생 · 보고)를 받습니다.

import type { ReactNode } from "@lynx-js/react";

import type { ConversationCast } from "../lib/conversation-cast";
import type { ItemAnswerReport } from "../lib/item-answer";
import { lessonSpeakingKey } from "../lib/lesson-speaking-skip";
import type { ActivityFinish, LessonPosition } from "../screens/learning/activity-finish";
import { CultureCardActivity } from "../screens/culture-card/CultureCardActivity";
import { ListeningActivity } from "../screens/listening/ListeningScreen";
import { PairMatchActivity } from "../screens/pair-match/PairMatchActivity";
import { ReadAloudActivity } from "../screens/read-aloud/ReadAloudActivity";
import { SentenceOrderActivity } from "../screens/sentence-order/SentenceOrderScreen";
import { SpeakWordActivity } from "../screens/speak-word/SpeakWordActivity";
import { SyllableBuildActivity } from "../screens/syllable-build/SyllableBuildActivity";
import { TypingActivity } from "../screens/typing/TypingActivity";
import { VocabCardActivity } from "../screens/vocab-card/VocabCardActivity";
import { choiceRomanizationOf } from "../lib/session-options";
import { WordChoiceActivity } from "../screens/word-choice/WordChoiceScreen";
import { activityGuideSubjectOf } from "./catalog-activity-guide-subject";
import { CatalogActivityGuideLayer } from "./CatalogActivityGuideLayer";
import { catalogLessonAudioOf } from "./catalog-lesson-audio";
import type { CatalogActivity, CatalogItemRef } from "./catalog-lesson-plan";
import type { Screen } from "./nav-state";
import type { ScreenWiring } from "./screen-wiring";
import { noteLessonAnswer } from "../lib/lesson-revealed-answers";

type LessonScreen = Extract<Screen, { name: "catalog-lesson" }>;

// 활동 하나를 그 학습형의 화면으로 그립니다. 망라 `switch`가 새 학습형을 컴파일 타임에 강제합니다.
// `cast`(상대 · 학습자의 이름 · 그림)는 대화 조립 아바타와 문화 확인 장면이 씁니다. `itemRefs`는 이 활동의 문항 순서대로
// 콘텐츠 문항 참조라, 채점 문항이 처음 판정될 때 올라온 보고를 문항 이벤트로 잇습니다. 다시 풀기 화면(`screen.review`)은
// 결과를 줄 넘기기로 올리고, 문항 이벤트를 내지 않도록 빈 `itemRefs`를 받습니다.
export function renderCatalogActivity(
  activity: CatalogActivity,
  lesson: LessonPosition,
  screen: LessonScreen,
  wiring: ScreenWiring,
  cast: ConversationCast,
  itemRefs: readonly CatalogItemRef[],
): ReactNode {
  // 화면 종류별 첫 안내 층으로 감쌉니다(ADR-0104) — 학습형으로만 판정하고, 다시 풀기 화면에서는 끕니다.
  return (
    <CatalogActivityGuideLayer
      key={guideLayerKeyOf(screen)}
      subject={activityGuideSubjectOf(activity)}
      enabled={screen.review === undefined}
    >
      {activityScreenOf(activity, lesson, screen, wiring, cast, itemRefs)}
    </CatalogActivityGuideLayer>
  );
}

// 층은 활동마다 새로 서야 판정이 그 활동 기준입니다 — 활동 화면의 열쇠와 같은 규칙입니다.
const guideLayerKeyOf = ({ episodeId, unitKey, activityIndex, review }: LessonScreen): string =>
  review === undefined
    ? `guide:${episodeId}:${unitKey}:${activityIndex}`
    : `guide:${episodeId}:${unitKey}:review:${review.outcomes.length}`;

function activityScreenOf(
  activity: CatalogActivity,
  lesson: LessonPosition,
  screen: LessonScreen,
  wiring: ScreenWiring,
  cast: ConversationCast,
  itemRefs: readonly CatalogItemRef[],
): ReactNode {
  const { episodeId, unitKey, activityIndex, review } = screen;
  // 다시 풀기 화면은 줄을 넘길 때마다 새로 섭니다 — 같은 문항이 또 서도(또 틀림) 처음 상태로 열리게 열쇠에 순번을 넣습니다.
  const key =
    review === undefined
      ? `${episodeId}:${unitKey}:${activityIndex}`
      : `${episodeId}:${unitKey}:review:${review.outcomes.length}`;
  const onFinish: ActivityFinish = (results, skippedCount, skippedIndexes) =>
    review === undefined
      ? wiring.onFinishCatalogActivity(
          episodeId,
          unitKey,
          activityIndex,
          results,
          skippedCount,
          skippedIndexes,
        )
      : wiring.onFinishCatalogReview(episodeId, unitKey, review, results);
  const onExit = wiring.onExitCatalogSession;
  // 단어 카드 활동이 끝나면 보인 카드를 단어장에 적고(ADR-0169) 평소처럼 잇습니다. 다시 풀기에는 카드가 없습니다.
  const onCardsFinish: ActivityFinish = (results, skippedCount, skippedIndexes) => {
    if (review === undefined) wiring.onCatalogCardsSeen(episodeId, itemRefs);
    onFinish(results, skippedCount, skippedIndexes);
  };
  const onItemAnswered = (report: ItemAnswerReport): void => {
    if (review === undefined) noteLessonAnswer(report); // 정답 보기 수(QA F1-13) — 다시 풀기는 만점 판정에 들지 않습니다
    const ref = itemRefs[report.questionIndex];
    if (ref !== undefined) wiring.onCatalogItemAnswered(episodeId, unitKey, ref, report);
  };
  // 소리 있는 활동이 함께 받는 값입니다 — 속도는 레슨 동안 이어지므로 활동이 바뀌어도 같은 상태를 읽습니다.
  const lessonAudio = catalogLessonAudioOf(wiring, episodeId, unitKey);
  // 마이크 권한 안내(ADR-0206) — 「이 레슨의 말하기 건너뜀」은 레슨 열쇠로 이어집니다.
  const mic = {
    lessonKey: lessonSpeakingKey(episodeId, unitKey),
    onEvent: wiring.onMicPermissionEvent,
  };
  switch (activity.form) {
    case "listening":
      return (
        <ListeningActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          sessionOptions={wiring.sessionOptions}
          lesson={lesson}
          lessonAudio={lessonAudio}
          onItemAnswered={onItemAnswered}
        />
      );
    case "sentence-order":
      return (
        <SentenceOrderActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          lesson={lesson}
          lessonAudio={lessonAudio}
          cast={cast}
          onItemAnswered={onItemAnswered}
          // 듣고 조립의 조각 로마자는 보기 로마자 설정을 따르고, 다시 풀기에서는 늘 섭니다(ADR-0153 ⟨2026-11-20⟩).
          inReview={review !== undefined}
          choiceRomanization={choiceRomanizationOf(wiring.sessionOptions)}
        />
      );
    case "word-choice":
      return (
        <WordChoiceActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          lesson={lesson}
          lessonAudio={lessonAudio}
          cast={cast}
          onItemAnswered={onItemAnswered}
          choiceRomanization={choiceRomanizationOf(wiring.sessionOptions)}
        />
      );
    case "typing":
      return (
        <TypingActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          lesson={lesson}
          lessonAudio={lessonAudio}
          insets={wiring.safeAreaInsets}
        />
      );
    case "vocab-card":
      return (
        <VocabCardActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onCardsFinish}
          lesson={lesson}
          // 카드 별(단어장 즐겨찾기, ADR-0169 즐겨찾기 개정) — 카드 순번은 `itemRefs` 순번과 같습니다.
          star={
            review === undefined
              ? {
                  initial: () => wiring.catalogCardStars(episodeId, itemRefs),
                  toggle: (cardIndex, starred) => {
                    const ref = itemRefs[cardIndex];
                    if (ref !== undefined) wiring.onCatalogCardStar(episodeId, ref, starred);
                  },
                }
              : undefined
          }
        />
      );
    case "pair-match":
      return (
        <PairMatchActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          lesson={lesson}
        />
      );
    case "culture-card":
      return (
        <CultureCardActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          lesson={lesson}
        />
      );
    case "syllable-build":
      return (
        <SyllableBuildActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          lesson={lesson}
          lessonAudio={lessonAudio}
          onItemAnswered={onItemAnswered}
        />
      );
    case "read-aloud":
      return (
        <ReadAloudActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          lesson={lesson}
          lessonAudio={lessonAudio}
          mic={mic}
        />
      );
    case "speak-word":
      return (
        <SpeakWordActivity
          key={key}
          questions={activity.questions}
          onExit={onExit}
          onFinish={onFinish}
          lesson={lesson}
          lessonAudio={lessonAudio}
          onItemAnswered={onItemAnswered}
          mic={mic}
        />
      );
    default: {
      const exhaustive: never = activity;
      return exhaustive;
    }
  }
}
