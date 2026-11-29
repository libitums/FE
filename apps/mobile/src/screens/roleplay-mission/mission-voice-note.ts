// 마이크 위 안내 한 줄의 순수 규칙입니다 — UI를 import하지 않습니다.

import type { UiCopy } from "../../lib/ui-copy.contract";
import type { RoleplayMissionCopy } from "../../lib/ui-copy-roleplay-mission";
import { recordClock } from "./mission-voice";
import type { MissionVoiceState } from "./mission-voice.contract";

/**
 * 마이크 위 한 줄 — 녹음 중(시간) · 받아 적는 중 · 받아 적기 실패. 「Listening…」 · 기기 쪽 실패는 대본형 롤플레이와 같은 문구
 * (`speaking.listening` · ADR-0206의 `micPermission.listenFailed`)이고, 서버 받아 적기의 갈래는 미션 문구(파이프라인 문서 §6.5)입니다.
 */
export function missionVoiceNote(
  voice: MissionVoiceState,
  copy: RoleplayMissionCopy,
  ui: UiCopy,
): string | null {
  if (voice.rec === "recording") return `${ui.speaking.listening} ${recordClock(voice.seconds)}`;
  if (voice.rec === "transcribing") return copy.extra.voice.transcribing;
  switch (voice.notice) {
    case null:
      return null;
    case "unavailable":
      return copy.speechUnavailable;
    case "failed":
      return ui.micPermission.listenFailed;
    default:
      return copy.extra.voice[voice.notice];
  }
}
