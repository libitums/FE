import { useEffect, useRef, useState } from "@lynx-js/react";
import type { Motion } from "@libitums/ui-lynx/motion";

import {
  initialQuestionTransitionPhase,
  questionTransitionDurationMs,
  questionTransitionKey,
  questionTransitionReducer,
  type QuestionTransitionPhase,
} from "./question-transition";

/**
 * 문항이 바뀔 때의 전환 상태를 돌립니다. 키가 바뀐 렌더에서 change를 먹이고,
 * primed는 다음 틱에 entering으로, entering은 전환 시간 뒤 idle로 옮깁니다.
 * 넘김 자물쇠 · 타이머 · 다른 상태에는 닿지 않으며 던지지 않습니다.
 */
export function useQuestionTransition(
  questionIndex: number,
  complete: boolean,
  motion: Motion,
): QuestionTransitionPhase {
  const [phase, setPhase] = useState<QuestionTransitionPhase>(() =>
    initialQuestionTransitionPhase(questionIndex),
  );
  const key = questionTransitionKey(questionIndex, complete);
  const previousKey = useRef(key);

  // 키가 바뀐 렌더는 바뀐 단계를 곧바로 돌려줍니다 — 이 렌더의 핸들러가 이미 새 문항의 것이라, 「아직 서지 않았다」를
  // 다음 렌더까지 미루면 그 사이 탭이 새 문항에 닿습니다(QA I8-1).
  let current = phase;
  if (previousKey.current !== key) {
    // oxlint-disable-next-line react/immutability -- ReactLynx useRef는 렌더 · effect에서 갱신하는 mutable ref입니다.
    previousKey.current = key;
    current = questionTransitionReducer(phase, "change");
    setPhase(current);
  }

  useEffect(() => {
    if (phase === "primed") {
      const timer = setTimeout(() => {
        setPhase((current) => questionTransitionReducer(current, "tick"));
      }, 0);
      return () => clearTimeout(timer);
    }
    if (phase === "entering") {
      const timer = setTimeout(() => {
        setPhase((current) => questionTransitionReducer(current, "end"));
      }, questionTransitionDurationMs(motion));
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase, motion]);

  return current;
}
