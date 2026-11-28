// 캐릭터 답 번역 줄의 후처리 검사(QA2 I2-6 · F3-4 · R-2). 순수 함수입니다.
//
// - script: 학습자 언어의 문자 체계 밖 글자(영어 줄의 타밀 「Lizkி」). 라틴 · 한글(가르치는 한국어 낱말) · 숫자 · 기호 · 이모지는 늘 괜찮다.
//   표에 없는 언어는 문자 체계를 모르니 보지 않는다.
// - glued_korean: 한글이 다른 문자와 한 낱말로 붙음(일본어 「1호線」). 띄우거나 따옴표로 가른 한국어 낱말은 괜찮다.
// - speaker_gender: 태국어 대사에서 남자 인물의 여성 어미(ค่ะ · คะ), 여자 인물의 남성 어미(ครับ). 행동 · 서술 줄은 보지 않는다.
//
// 앞의 둘은 다시 번역해도 남으면 그 줄 번역을 숨기고, 성별 어미는 다시 번역만 한다(`chat-send-translate.ts`).

import type { PersonaCard } from "./chat-send.contract.ts";
import type { SegmentKind } from "./companion-contract/index.ts";

export type SpeakerGender = "male" | "female";
export type TranslationProblem = "script" | "glued_korean" | "speaker_gender";

// 운영 인물(companion.characters, 2026-11-29). 페르소나에 `gender`가 생기면 그쪽이 먼저다.
const knownGenders: Readonly<Record<string, SpeakerGender>> = {
  덕수쌤: "male",
  정윤경: "female",
  미나: "female",
  한도윤: "male",
  서재민: "male",
  차서연: "female",
  권해준: "male",
  송다은: "female",
  임건우: "male",
};

export function speakerGender(
  persona: Pick<PersonaCard, "name" | "gender"> | null,
): SpeakerGender | null {
  if (persona === null) return null;
  return persona.gender ?? knownGenders[persona.name] ?? null;
}

// 언어(BCP 47 앞부분)마다 라틴 · 한글 밖에 더 쓰는 문자 체계.
const extraScripts: Readonly<Record<string, RegExp | null>> = {
  en: null,
  es: null,
  id: null,
  ms: null,
  vi: null,
  ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
  zh: /[\p{Script=Han}\p{Script=Bopomofo}]/u,
  th: /\p{Script=Thai}/u,
  my: /\p{Script=Myanmar}/u,
};
const baseScripts = /[\p{Script=Latin}\p{Script=Hangul}\p{Script=Common}\p{Script=Inherited}]/u;
const letters = /[\p{L}\p{M}]/gu;
const glued =
  /\p{Script=Hangul}(?!\p{Script=Hangul})[\p{L}\p{M}]|(?!\p{Script=Hangul})[\p{L}\p{M}]\p{Script=Hangul}/u;
const thaiFemale = /ค่ะ|คะ(?![\p{L}\p{M}])/u;
const thaiMale = /ครับ/u;

const language = (l1: string) => l1.toLowerCase().split("-")[0] ?? "";

function foreignScript(line: string, l1: string): boolean {
  const lang = language(l1);
  if (!(lang in extraScripts)) return false;
  const extra = extraScripts[lang] ?? null;
  return (line.match(letters) ?? []).some(
    (char) => !baseScripts.test(char) && (extra === null || !extra.test(char)),
  );
}

function wrongGender(line: string, l1: string, gender: SpeakerGender | null): boolean {
  if (language(l1) !== "th" || gender === null) return false;
  return gender === "male" ? thaiFemale.test(line) : thaiMale.test(line);
}

/** 번역 줄 하나의 문제들. 없으면 빈 배열. */
export function translationProblems(
  line: string,
  input: {
    readonly l1: string;
    readonly kind: SegmentKind;
    readonly gender: SpeakerGender | null;
  },
): TranslationProblem[] {
  const problems: TranslationProblem[] = [];
  if (foreignScript(line, input.l1)) problems.push("script");
  if (glued.test(line)) problems.push("glued_korean");
  if (input.kind === "speech" && wrongGender(line, input.l1, input.gender))
    problems.push("speaker_gender");
  return problems;
}

/** 다시 번역해도 남으면 그 줄 번역을 숨기는 문제(성별 어미는 뜻이 통하니 남긴다). */
export const hidesLine = (problems: readonly TranslationProblem[]): boolean =>
  problems.some((problem) => problem !== "speaker_gender");
