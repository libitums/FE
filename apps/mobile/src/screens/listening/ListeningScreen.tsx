import { useUiCopy } from "../../lib/ui-copy";
import { useEffect, useMemo, useReducer } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import { announce, announceCompletion } from "../../lib/accessibility";
import { LearningShell } from "../learning/LearningShell";
import { LearningActivityComplete } from "../learning/LearningActivityComplete";
import { listeningRevealAnnouncement } from "./listening-copy";
import { ListeningPrompt } from "./ListeningPrompt";
import { ListeningSilentPrompt } from "./ListeningSilentPrompt";
import { QuestionOptions } from "../../components/QuestionOptions";
import type { QuestionOptionsState } from "../../components/QuestionOptions";
import { useListenAudio } from "../../components/use-listen-audio";
import {
  answeredResultOf,
  choiceAccessibilityLabel,
  hasAnswered,
  initialListeningSessionState,
  isSessionComplete,
  listeningCompletionAnnouncement,
  listeningQuestionDensityOf,
  listeningSessionReducer,
  sessionAnswerResults,
} from "./listening";
import { listenCueOf, standaloneLessonAudio } from "../../lib/question-audio";
import type { LessonAudio } from "../../lib/question-audio";
import type { ItemAnswerReporter } from "../../lib/item-answer";
import { choiceReport } from "../../lib/item-answer";
import { choiceRomanizationOf, type SessionOptions } from "../../lib/session-options";
import {
  choiceMarkAt,
  judgedOptionsState,
  questionOptionsOf,
} from "../../components/question-options";
import { advanceDelayAfter } from "../learning/answer-advance";
import { handsOffAfter, lessonCounter } from "../learning/activity-finish";
import { useLearningDensity } from "../learning/use-learning-density";
import type { ActivityFinish, LessonPosition } from "../learning/activity-finish";
import type { ListeningQuestion } from "./listening-questions";

import "./listening-screen.css";

// **DOM 순서가 곧 계약입니다** — 낭독 순서 = DOM 순서이므로 시각으로 뒤집지 않습니다.
//
// 세션 상태는 이 화면이 소유하고 순수 함수 `listeningSessionReducer`를 소비합니다.
// 판정·완료·응답 여부를 상태에 적지 않습니다 — 전부 파생입니다.
//
// **뼈대는 이 화면의 것이 아닙니다**(2026-09-27, Figma 65-14). 상단 바·세션 헤더·
// 지시문·무대 카드·아래 버튼은 `LearningShell`이 집니다. 이 화면이 아는 것은 카드
// **안**에 무엇이 서는가와, 아래 버튼이 지금 무엇을 해야 하는가뿐입니다.
export type ListeningActivityProps = {
  readonly questions: readonly ListeningQuestion[];
  readonly onExit: () => void;
  readonly onFinish: ActivityFinish;
  readonly sessionOptions: SessionOptions;
  /** 카탈로그 레슨 안의 위치입니다. 활동 하나가 한 세션이면 주지 않습니다. */
  readonly lesson?: LessonPosition;
  /** 레슨의 소리 설정(속도 · 자동 재생 · 보고)입니다. 없으면 단독 활동의 기본값입니다. */
  readonly lessonAudio?: LessonAudio;
  /** 문항이 처음 판정되는 순간 한 번 부릅니다(측정). */
  readonly onItemAnswered?: ItemAnswerReporter;
};

export function ListeningActivity({
  questions,
  onExit,
  onFinish,
  sessionOptions,
  lesson,
  lessonAudio,
  onItemAnswered,
}: ListeningActivityProps): ReactNode {
  const copy = useUiCopy();
  const deviceDensity = useLearningDensity();
  const [state, dispatch] = useReducer(listeningSessionReducer, initialListeningSessionState);

  // 완료는 파생입니다. 완료 시점에는 `questionIndex`가 문항 수와 같아 조회할 문항이
  // 없습니다 — 그래서 여기서 한 번만 갈라 아래에서 다시 묻지 않습니다.
  const complete = isSessionComplete(state, questions.length);
  const question = complete ? null : questions[state.questionIndex];
  // 긴 제시문은 기기와 무관하게 compact입니다 — 셸에도 같은 값을 내립니다.
  const density =
    question === null ? deviceDensity : listeningQuestionDensityOf(deviceDensity, question);
  const answered = question !== null && hasAnswered(state);

  // 재생의 주인은 이 화면입니다 — 껍데기가 무대를 다시 세워도 소리가 끊기지 않습니다.
  // 문항 순번이 재생의 키입니다 — 같은 음성이 두 문항 연속이어도 둘째가 자동 재생됩니다.
  const playback = useListenAudio(
    listenCueOf(String(state.questionIndex), question?.audio),
    lessonAudio ?? standaloneLessonAudio(sessionOptions),
  );

  // 종료 상태가 **처음 존재하게 되는 순간**, 정확히 한 번입니다(ADR-0016 D11-2).
  // dep이 `complete` 하나입니다 — 리듀서가 `questionIndex`를 늘리기만 하므로 이
  // 파생값은 false→true로 **한 번만** 갈립니다. 그래서 재렌더로는 다시 돌지 않고,
  // 마운트 때 이미 true면 그 순간이 「처음 존재하게 되는 순간」이라 거기서 한 번
  // 돕니다. cleanup이 없습니다 — 낭독은 취소할 수 있는 자원이 아닙니다(D11-2).
  useEffect(() => {
    if (!complete) {
      return;
    }
    announceCompletion(listeningCompletionAnnouncement(copy.common.seeResults, copy));
  }, [complete]);

  // 아래 버튼이 지금 무엇인가입니다. 셋째 갈래는 **버튼이 없는 것**입니다 — 아직
  // 고르지 않았으면 `다음`이 할 일이 없고, 영구히 눌리지 않는 버튼을 두지 않습니다
  // (ADR-0016 D10).
  // 아래 버튼이 서는 자리는 **세션이 끝났을 때 하나뿐**입니다. 문항 사이는 버튼 없이
  // 스스로 넘어갑니다(아래 `advance`) — 고른 순간 판정이 이미 났고, 그 다음에 할 일은
  // 「다음」 하나뿐이라 누르게 할 이유가 없습니다.
  const action =
    question === null
      ? {
          label: copy.common.seeResults,
          // 이 화면에는 건너뛰기가 없습니다 — 셋째 인자는 늘 0입니다(D8, speaking만 다른 값을 냅니다).
          run: () => onFinish(sessionAnswerResults(questions, state.answeredChoiceIndexes), 0),
        }
      : undefined;

  // 고른 뒤 2.5초입니다. 배지와 고른 보기의 색을 둘 다 볼 만큼이고, 기다리는 느낌이
  // 아직 안 드는 값으로 골랐습니다. 그 전에 화면을 누르면 즉시 넘어갑니다 — 시간제한이
  // 생기는 자리라 조작을 남깁니다(WCAG 2.2.1).
  //
  // **참조가 곧 걸음의 정체입니다.** 껍데기는 이 객체가 갈릴 때 타이머를 다시 걸고,
  // 같은 객체를 두 번 밟지 않는 것으로 자동 넘김과 손 넘김의 겹침을 막습니다. 그래서
  // 매 렌더마다 새로 만들면 **관계없는 리렌더 하나가 기다림을 처음부터 되돌립니다** —
  // 2.4초까지 기다린 사람이 다시 2.5초를 기다리고, 그 사이 무엇이 잘못됐는지 화면에
  // 아무 표시도 남지 않습니다.
  //
  // dep 둘이 걸음의 정체 전부입니다: 어느 문항인가(`question`)와 그 문항에
  // 응답했는가(`selectedChoiceIndex`). 응답 여부를 `hasAnswered`로 읽으면서 dep에는
  // 그것이 보는 필드를 적습니다 — 「응답했다」의 정본은 여전히 그 함수 하나입니다.
  // `dispatch`는 `useReducer`가 고정해 줍니다.
  //
  // 레슨의 중간 활동이면 마지막 문항에서 완료 카드를 거치지 않고 곧바로 결과를 올려 다음 학습형으로 갑니다.
  const advance = useMemo(() => {
    const selected = state.selectedChoiceIndex;
    if (question === null || selected === null) return undefined;
    const handsOff = handsOffAfter(lesson, state.questionIndex, questions.length);
    return {
      label: copy.common.continue,
      run: () =>
        handsOff
          ? onFinish(sessionAnswerResults(questions, [...state.answeredChoiceIndexes, selected]), 0)
          : dispatch({ type: "nextQuestion" }),
      // 틀리면 정답 보기를 함께 보이고 Continue를 기다립니다(D1-C).
      delayMs: advanceDelayAfter(answeredResultOf(state, question), 2500),
    };
  }, [question, state.selectedChoiceIndex, copy]);
  const optionsState: QuestionOptionsState =
    question !== null && state.selectedChoiceIndex !== null
      ? judgedOptionsState(state.selectedChoiceIndex, question.answerIndex, "disabled")
      : { kind: "open" };
  const counter = lessonCounter(
    lesson,
    question === null ? Math.max(0, questions.length - 1) : state.questionIndex,
    questions.length,
  );

  // 보기 로마자는 답하기 전부터 섭니다 — 제시 카드는 답 전에 재생 줄만 남깁니다.
  const options =
    question === null
      ? []
      : questionOptionsOf(
          {
            choices: question.choices,
            ...(question.choiceRomanizations === undefined
              ? {}
              : { romanizations: question.choiceRomanizations }),
          },
          choiceRomanizationOf(sessionOptions),
        );

  return (
    <LearningShell
      form="listening"
      // 완료 화면은 마지막 문항의 N/N을 유지하며 별도 문항으로 세지 않습니다.
      questionIndex={counter.questionIndex}
      questionCount={counter.questionCount}
      complete={complete}
      instruction={question?.instruction ?? copy.listening.instruction}
      onExit={onExit}
      actionLabel={action?.label}
      onAction={action?.run}
      advance={advance}
      verdict={question !== null && answered ? answeredResultOf(state, question) : undefined}
      densityOverride={density === "compact" ? "compact" : undefined}
      /* 보기는 무대 카드 **밖**입니다(Figma 53-14231) — 카드는 「무엇을 들었나」를
         말하고, 고르는 일은 그 아래 작업 영역에서 합니다. */
      workspace={
        question === null ? undefined : (
          <QuestionOptions
            testId="listening-screen-choices"
            groupLabel={question.instruction ?? copy.listening.instruction}
            options={options}
            accessibilityLabels={options.map((option, choiceIndex) =>
              // 고른 보기는 판정, 틀렸을 때 드러난 정답 보기는 「correct answer」를 덧붙입니다(D1-C).
              choiceAccessibilityLabel(
                option.text,
                choiceMarkAt(state.selectedChoiceIndex, question.answerIndex, choiceIndex),
                copy,
                option.romanization,
              ),
            )}
            layout="stack"
            density={density}
            state={optionsState}
            onSelect={(index) => {
              const result = index === question.answerIndex ? "correct" : "incorrect";
              // 대본이 숨겨져 있다가 판정으로 처음 나타나는 순간, 문항당 한 번 낭독합니다.
              if (
                !hasAnswered(state) &&
                question.audio !== null &&
                !sessionOptions["show-transcript"]
              ) {
                announce(
                  listeningRevealAnnouncement(result, question.prompt, question.romanization, copy),
                );
              }
              if (!hasAnswered(state)) {
                onItemAnswered?.(
                  choiceReport(question, state.questionIndex, result, density, index),
                );
              }
              dispatch({ type: "selectChoice", choiceIndex: index });
              playback.answered(result);
            }}
          />
        )
      }
      card={
        <view className="listening-screen-content" data-testid="listening-screen-content">
          {/* 제시 채널입니다. 오디오가 생기면 **이 컴포넌트만** 통째로 갈립니다. 판정 배지는 이 카드 안이 아니라
              셸의 지시문 자리에 섭니다(`verdict`). */}
          {question === null ? null : question.audio === null ? (
            // 소리가 없는 문항입니다 — 대본이 유일한 단서라 `show-transcript`와 무관하게 섭니다.
            <ListeningSilentPrompt
              text={question.prompt}
              romanization={question.romanization}
              density={density}
            />
          ) : (
            <ListeningPrompt
              text={question.prompt}
              romanization={question.romanization}
              sessionOptions={sessionOptions}
              revealed={answered}
              playback={playback}
              density={density}
            />
          )}

          {/* 완료문입니다. 문항이 서 있던 그 상자에 결과가 대신 섭니다. */}
          {question === null ? (
            <LearningActivityComplete
              questionCount={questions.length}
              lesson={lesson}
              testId="listening-screen-complete"
            />
          ) : null}
        </view>
      }
    />
  );
}
