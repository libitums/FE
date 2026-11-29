// 상대역 말 자동 재생의 결선입니다 — 기기에 기억한 켬/끔(`mission-autoplay-storage.ts`), 새 상대역 말(진입 대사 포함)의 한 번 재생,
// 대화 기록 시트 머리의 토글(끄면 재생을 멈춤). 꺼도 다시 듣기 · 힌트 예문 듣기는 됩니다. 행동 지문은 서버가 읽지 않습니다.

import { useEffect, useState } from "@lynx-js/react";

import { loadMissionAutoPlay, saveMissionAutoPlay } from "./mission-autoplay-storage";
import type { MissionLine } from "./roleplay-mission.contract";
import type { MissionVoiceControl } from "./use-mission-voice";

export function useMissionAutoPlay(
  voice: MissionVoiceControl,
  lines: readonly MissionLine[],
): { readonly on: boolean; readonly toggle: () => void } {
  const [on, setOn] = useState(loadMissionAutoPlay);
  const lastThem = [...lines].reverse().find((line) => line.kind === "them");
  const lastMessageId = lastThem?.kind === "them" ? lastThem.messageId : null;
  useEffect(() => {
    if (lastMessageId !== null && on)
      voice.autoPlay(lastMessageId, { kind: "message", message_id: lastMessageId });
  }, [lastMessageId]);
  const toggle = () => {
    const next = !on;
    setOn(next);
    saveMissionAutoPlay(next);
    if (!next) voice.stopPlayback();
  };
  return { on, toggle };
}
