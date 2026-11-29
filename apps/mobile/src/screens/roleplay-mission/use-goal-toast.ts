// 목표 토스트의 결선입니다(안 A ⑤) — 목표가 새로 이뤄지면 그 목표(필수 먼저)를 2초 동안 돌려주고 화면 읽기 프로그램에 낭독합니다.
// 어느 목표가 방금 이뤄졌는지는 순수 함수(`justDoneGoals`)가 가립니다.

import { useEffect, useRef, useState } from "@lynx-js/react";

import { announce } from "../../lib/accessibility";
import type { RoleplayMissionCopy } from "../../lib/ui-copy-roleplay-mission";
import { justDoneGoals } from "./mission-scene";
import type { MissionGoalState } from "./roleplay-mission.contract";

export const GOAL_TOAST_MS = 2000;

export function useGoalToast(
  goals: readonly MissionGoalState[],
  copy: RoleplayMissionCopy,
): MissionGoalState | null {
  const before = useRef(goals);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<MissionGoalState | null>(null);
  useEffect(() => {
    const fresh = justDoneGoals(before.current, goals);
    before.current = goals;
    const first = fresh[0];
    if (first === undefined) return;
    setToast(first);
    const tag = first.required ? copy.required : copy.optional;
    announce(`${copy.scene.goalDone} · ${tag}: ${first.label.en}`);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      setToast(null);
    }, GOAL_TOAST_MS);
  }, [goals, copy]);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );
  return toast;
}
