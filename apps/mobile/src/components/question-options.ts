// 문항 보기(OptionSelector)로 가는 순수 변환입니다.

import type { OptionSelectorOption, OptionSelectorProps } from "@libitums/ui-lynx/option-selector";

import type { AnswerResult } from "../lib/answer-result";
import type { LearningDensity } from "../lib/learning-density";
import type { ChoiceRomanization } from "../lib/session-options";

export type QuestionOption = {
  readonly text: string;
  readonly romanization?: string;
  readonly meaning?: string;
};

export type ChoiceTexts = {
  readonly choices: readonly string[];
  readonly romanizations?: readonly (string | null)[];
  readonly meanings?: readonly string[];
};

/** 보기 글 · 로마자(켬일 때만) · 뜻을 보기 목록으로 묶습니다 — 뜻은 길이가 같을 때만 싣습니다. */
export function questionOptionsOf(
  texts: ChoiceTexts,
  display: ChoiceRomanization,
): readonly QuestionOption[] {
  const { choices, romanizations, meanings } = texts;
  const withMeanings = meanings !== undefined && meanings.length === choices.length;
  return choices.map((text, index) => {
    const romanization = display === "shown" ? romanizations?.[index] : undefined;
    const meaning = withMeanings ? meanings[index] : undefined;
    return {
      text,
      ...(romanization === undefined || romanization === null || romanization === ""
        ? {}
        : { romanization }),
      ...(meaning === undefined ? {} : { meaning }),
    };
  });
}

export type QuestionOptionsState =
  | { readonly kind: "open" }
  | { readonly kind: "waiting" }
  | {
      readonly kind: "judged";
      readonly index: number;
      readonly result: AnswerResult;
      readonly rest: "disabled" | "collapsed";
      /** 오답이면 함께 드러낼 정답 보기 번호입니다(D1-C 2026-11-28) — correct 꼴로 섭니다. */
      readonly answer?: number;
    };

/** 보기 하나가 지는 판정 표시입니다 — 고른 보기의 판정, 또는 오답 뒤 드러난 정답(`answer`). */
export type ChoiceMark = AnswerResult | "answer";

/**
 * 고른 뒤의 보기 상태입니다. 오답이고 나머지 보기가 남아 있으면(`disabled`) 정답 보기를 드러냅니다(D1-C). 접힘(문화 확인
 * 해설 판)은 고른 보기 하나만 남아 드러낼 칸이 없습니다.
 */
export function judgedOptionsState(
  selected: number,
  answerIndex: number,
  rest: "disabled" | "collapsed",
): QuestionOptionsState {
  const correct = selected === answerIndex;
  return {
    kind: "judged",
    index: selected,
    result: correct ? "correct" : "incorrect",
    rest,
    ...(correct || rest === "collapsed" ? {} : { answer: answerIndex }),
  };
}

/** 보기 낭독의 판정 꼬리입니다 — 답 전은 모두 `null`, 고른 보기는 판정, 오답 뒤 정답 보기는 `answer`입니다. */
export function choiceMarkAt(
  selected: number | null,
  answerIndex: number,
  index: number,
): ChoiceMark | null {
  if (selected === null) return null;
  if (index === selected) return selected === answerIndex ? "correct" : "incorrect";
  return index === answerIndex ? "answer" : null;
}

export type QuestionOptionsLayout = "stack" | "grid";

export type QuestionOptionsInput = {
  readonly groupLabel: string;
  readonly options: readonly QuestionOption[];
  readonly accessibilityLabels: readonly string[];
  readonly layout: QuestionOptionsLayout;
  readonly density: LearningDensity;
  readonly state: QuestionOptionsState;
};

const OPTION_ID_PREFIX = "choice-";

/** 보기 번호에서 OptionSelector 옵션 id를 짓습니다. */
export function questionOptionId(index: number): string {
  return `${OPTION_ID_PREFIX}${index}`;
}

/** 옵션 id에서 보기 번호를 되돌립니다. 모르는 id면 `null`입니다. */
export function questionOptionIndexOf(id: string): number | null {
  if (!id.startsWith(OPTION_ID_PREFIX)) return null;
  const digits = id.slice(OPTION_ID_PREFIX.length);
  return /^\d+$/.test(digits) ? Number(digits) : null;
}

function optionOf(input: QuestionOptionsInput, index: number): OptionSelectorOption | null {
  const option = input.options[index];
  if (option === undefined) return null;
  return {
    id: questionOptionId(index),
    label: option.text,
    accessibilityLabel: input.accessibilityLabels[index] ?? option.text,
    ...(option.romanization === undefined ? {} : { romanization: option.romanization }),
    ...(option.meaning === undefined ? {} : { meaning: option.meaning }),
  };
}

/**
 * 화면 상태를 OptionSelector props로 바꿉니다. 판정 뒤에는 확정(committed)으로 두고 고른 보기에만 판정을 싣습니다.
 * 접힘이면 고른 보기 하나만 남깁니다. 기다림은 열림과 같은 props입니다(흐림 · 탭 흡수는 컴포넌트 몫).
 */
export function questionOptionSelectorPropsOf(
  input: QuestionOptionsInput,
): Omit<OptionSelectorProps, "onChange" | "onCommit"> {
  const { state } = input;
  const judged = state.kind === "judged" ? state : null;
  const indexes =
    judged !== null && judged.rest === "collapsed"
      ? [judged.index]
      : input.options.map((_, index) => index);
  const options = indexes.flatMap((index): OptionSelectorOption[] => {
    const option = optionOf(input, index);
    if (option === null) return [];
    if (judged?.index === index) return [{ ...option, feedback: judged.result }];
    return [judged?.answer === index ? { ...option, feedback: "correct" } : option];
  });
  return {
    groupLabel: input.groupLabel,
    options,
    selectedIds: judged === null ? [] : [questionOptionId(judged.index)],
    ...(judged === null ? {} : { committed: true }),
    variant: "outlined-subtle",
    size: input.density === "compact" ? "s" : "m",
    selection: "single",
    commit: "immediate",
    layout: input.layout,
    contentLanguage: "learning",
    languageTag: "ko",
  };
}
