// 듣기 학습 화면에 나가는 문자열과 발화 문구를 소유합니다. UI를 import하지
// 않습니다.

import type { UiCopy } from "../../lib/ui-copy.contract";
import type { AnswerResult } from "../../lib/answer-result";
import type { ChoiceMark } from "../../components/question-options";

// 접미사는 lib/answer-result.ts의 answerResultLabel이 냅니다. 구분자는
// 쉼표 + 공백입니다(ADR-0016 D3). 판정이 **없는** 경우는 접미사를 붙이지
// 않습니다 — 응답 전 네 보기가 전부 접미사를 달면 답을 미리 알려 주는
// 것이 됩니다.
export function choiceAccessibilityLabel(
  text: string,
  result: ChoiceMark | null,
  copy: UiCopy,
  romanization?: string,
): string {
  // 로마자는 다른 화면처럼 `Pronunciation:` 접두로 읽습니다(ADR-0084 D19) — 한글 · 뜻과 소리로 가립니다.
  const base =
    romanization === undefined ? text : `${text}, ${copy.readAloud.pronunciation(romanization)}`;
  if (result === null) {
    return base;
  }
  return `${base}, ${result === "answer" ? copy.common.correctAnswerSuffix : copy.common.answerResultSuffix[result]}`;
}

// ---------------------------------------------------------------- 완료 전이 발화

/**
 * 완료 전이의 발화 문자열입니다. 구분자는 쉼표+공백 — D3이 고른 부호를 그대로
 * 씁니다(`평가 결과, 통과` · `채점 결과, 정답`과 같은 형태).
 *
 * 인자는 **완료 상태에서 유일한 조작 단위의 라벨**입니다. 발화는 떠다니므로
 * *무엇이* 끝났는지(앞절)와 *이제 무엇이 남았는지*(뒷절)가 소리 안에 있어야
 * 합니다.
 *
 * 앞절은 리터럴을 다시 적지 않고 문구표 `copy.common.allQuestionsDone`을 지납니다 —
 * 화면이 렌더하는 낱말과 발화가 담는 낱말이 **같은 표를 지납니다.**
 */
export function listeningCompletionAnnouncement(nextActionLabel: string, copy: UiCopy): string {
  return `${copy.common.allQuestionsDone}, ${nextActionLabel}`;
}

/** 대본이 숨겨진 채 판정이 났을 때의 낭독입니다 — 정오, 한국어 대본, 로마자를 한 번에 읽습니다. */
export function listeningRevealAnnouncement(
  result: AnswerResult,
  text: string,
  romanization: string,
  copy: UiCopy,
): string {
  return `${copy.common.answerResult[result]}. ${text}. ${romanization}`;
}
