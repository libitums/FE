import type { ReactNode } from "@lynx-js/react";

import { readingOf } from "../../lib/romanization-display";
import type { ChoiceRomanization } from "../../lib/session-options";
import {
  storyCallTestIds as ids,
  type StoryCallLineView,
  type StoryCallText,
} from "./story-call.contract";

// 가운데 대사 한 줄 · 끊김 지문의 읽기 줄입니다(ADR-0088 D6 · ADR-0188).

// 로마자 켬이면 한글 아래 읽기 줄(콘텐츠 로마자, 없으면 변환)이 섭니다(ADR-0188 D3).
// 낭독은 「Pronunciation: …」 접두입니다(ADR-0084 D19).
export function readingLine(
  text: StoryCallText,
  romanization: ChoiceRomanization,
  pronunciation: (romanization: string) => string,
  testId: string,
): ReactNode {
  const reading = romanization === "shown" ? readingOf(text.ko, text.roman) : null;
  return reading === null ? null : (
    <text
      className="story-call-line-roman"
      data-testid={testId}
      accessibility-element={true}
      accessibility-label={pronunciation(reading)}
    >
      {reading}
    </text>
  );
}

export function CallLine({
  line,
  me,
  romanization,
  pronunciation,
}: {
  line: StoryCallLineView;
  me: string;
  romanization: ChoiceRomanization;
  pronunciation: (romanization: string) => string;
}): ReactNode {
  return (
    <view
      className={`story-call-line story-call-line-${line.kind}`}
      data-testid={ids.line}
      data-kind={line.kind}
    >
      <text className="story-call-line-label" data-testid={ids.lineLabel}>
        {line.kind === "self" ? me : line.label}
      </text>
      <text className="story-call-line-text" data-testid={ids.lineText}>
        {line.text.ko}
      </text>
      {readingLine(line.text, romanization, pronunciation, "story-call-line-roman")}
      {line.text.en === "" ? null : <text className="story-call-line-en">{line.text.en}</text>}
    </view>
  );
}

/** 대사 면(누르면 다음 줄)의 낭독 — 화자 · 한국어 · 읽기 · 번역을 읽고 동작 이름을 붙입니다. 줄이 아직이면 연결 중. */
export function storyCallStageLabel(input: {
  readonly line: StoryCallLineView | undefined;
  readonly me: string;
  readonly connecting: string;
  readonly nextLine: string;
  readonly reading: string | null;
}): string {
  const { line } = input;
  if (line === undefined) return `${input.connecting} ${input.nextLine}`;
  const speaker = line.kind === "self" ? input.me : line.label;
  const parts = [line.text.ko, input.reading ?? "", line.text.en].filter((part) => part !== "");
  return `${speaker}: ${parts.join(" ")} ${input.nextLine}`;
}
