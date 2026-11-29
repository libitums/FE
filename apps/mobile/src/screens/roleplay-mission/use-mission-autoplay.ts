// 상대역 말 자동 재생의 결선입니다 — 기기에 기억한 켬/끔(`mission-autoplay-storage.ts`), 새 상대역 말(진입 대사 포함)의 한 번 재생,
// 대화 기록 시트 머리의 토글(끄면 재생을 멈춤). 꺼도 다시 듣기 · 힌트 예문 듣기는 됩니다. 행동 지문은 서버가 읽지 않습니다.
// `pending`은 켜져 있는데 새 상대 말의 재생을 아직 걸지 않은 한 순간 — 답이 온 그 렌더에 마이크가 잠깐 풀리지 않게(차례 띠).

import { useEffect, useState } from "@lynx-js/react";

import { loadMissionAutoPlay, saveMissionAutoPlay } from "./mission-autoplay-storage";
import type { MissionLine } from "./roleplay-mission.contract";
import type { MissionVoiceControl } from "./use-mission-voice";

export function useMissionAutoPlay(
  voice: MissionVoiceControl,
  lines: readonly MissionLine[],
): { readonly on: boolean; readonly pending: boolean; readonly toggle: () => void } {
  const [on, setOn] = useState(loadMissionAutoPlay);
  const [handled, setHandled] = useState<string | null>(null);
  const lastThem = [...lines].reverse().find((line) => line.kind === "them");
  const lastMessageId = lastThem?.kind === "them" ? lastThem.messageId : null;
  useEffect(() => {
    if (lastMessageId !== null && on)
      voice.autoPlay(lastMessageId, { kind: "message", message_id: lastMessageId });
    setHandled(lastMessageId);
  }, [lastMessageId]);
  const pending = on && lastMessageId !== null && lastMessageId !== handled;
  const toggle = () => {
    const next = !on;
    setOn(next);
    saveMissionAutoPlay(next);
    if (!next) voice.stopPlayback();
  };
  return { on, pending, toggle };
}

/** 다시 듣기 단추 — 그 말을 합성 · 재생 중이면 멈추고(멈추면 마이크가 풀림, 2026-11-30), 아니면 처음부터 재생합니다. */
export function toggleMissionReplay(voice: MissionVoiceControl, messageId: string): void {
  const { key, status } = voice.state.playback;
  if (key === messageId && status !== "idle") voice.stopPlayback();
  else voice.play(messageId, { kind: "message", message_id: messageId });
}
