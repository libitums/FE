// 롤플레이 미션의 서버 출처 · 기기 음성을 앱 호스트에 잇는 자리입니다 — 저장된 로그인(`currentAccessToken`) · 설정 · 전송
// (`send`) · 호스트 SSE(`chatStreamClient`) · 녹음 모듈(`missionRecorder`) · 재생(`playAudio`) · 마이크 권한(#709 흐름).
// 결선(`roleplay-mission-wiring.ts`)만 부르고, background 스레드(효과 · 이벤트)에서만 실행됩니다.

import { playAudio, stopAudio } from "../lib/audio";
import { chatStreamClient } from "../lib/chat-stream";
import { missionRecorder } from "../lib/mission-recorder";
import { readNetworkProperties } from "../lib/network-status";
import { currentAccessToken } from "../lib/progress-api";
import { getSpeechStatus, requestSpeechPermissions } from "../lib/speech-recognition";
import type { SpeechStatus } from "../lib/speech-recognition";
import { supabaseConfig } from "../lib/supabase-config";
import { send } from "../lib/supabase-transport";
import { uuidV4 } from "../screens/messenger-chat/chat-remote-notes";
import { createMissionRemote } from "../screens/roleplay-mission/mission-server-source";
import { createHostAudioDevice } from "../screens/roleplay-mission/mission-host-device";
import type { MissionAudioDevice } from "../screens/roleplay-mission/mission-voice.contract";
import type { MissionSource } from "../screens/roleplay-mission/roleplay-mission.contract";

/** 미션 서버 출처 — 받아 적기는 녹음 모듈이 있을 때만(없으면 `voice_not_configured`로 실패). */
export function missionServerSource(): MissionSource {
  const recorder = missionRecorder();
  return createMissionRemote({
    token: () => currentAccessToken(),
    config: supabaseConfig,
    post: (build, timeoutMs) => send(build, true, timeoutMs),
    stream: chatStreamClient,
    uuid: () => uuidV4(),
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    isOffline: () => readNetworkProperties().network === "offline",
    upload: recorder === null ? null : recorder.upload,
  });
}

/** 권한 상태 하나를 약속으로 — 조회가 안 되는 호스트면 null. */
const statusOf = (
  ask: (done: (status: SpeechStatus) => void) => string,
): Promise<SpeechStatus | null> =>
  new Promise((resolve) => {
    if (ask(resolve) === "unavailable") resolve(null);
  });

/**
 * 마이크를 쓸 수 있는가 — 아직 묻지 않았으면 기존 권한 요청(`requestSpeechPermissions`, #709)으로 묻습니다. 허용 `true` ·
 * 거부 · 제한 `false` · 조회가 안 되면 `null`(녹음 모듈이 직접 판정).
 */
export async function ensureMissionMic(): Promise<boolean | null> {
  const status = await statusOf(getSpeechStatus);
  if (status === null) return null;
  if (status.microphone === "granted") return true;
  if (status.microphone !== "not-determined") return status.microphone === "unknown" ? null : false;
  const answered = await statusOf(requestSpeechPermissions);
  if (answered === null || answered.microphone === "unknown") return null;
  return answered.microphone === "granted";
}

/** 호스트 녹음 · 재생. 녹음 모듈이 없는 호스트면 null. */
export function missionHostDevice(): MissionAudioDevice | null {
  const recorder = missionRecorder();
  if (recorder === null) return null;
  return createHostAudioDevice({
    recorder,
    ensureMic: ensureMissionMic,
    play: (url, onEnd) => playAudio(url, onEnd),
    stopPlayback: stopAudio,
  });
}
