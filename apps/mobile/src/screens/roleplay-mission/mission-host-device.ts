// 미션 기기 음성의 실제 구현입니다 — 녹음은 호스트 `MissionRecorderModule`(`lib/mission-recorder.ts`), 재생은 기존
// `AudioPlaybackModule`의 주소 재생(`lib/audio.ts`). 권한은 묻지 않은 때만 기존 마이크 권한 흐름(#709)으로 묻고, 거부면
// `denied`(화면이 거부 시트). 순수 조립만 합니다 — 호스트 접점은 결선이 넣습니다(테스트는 가짜).

import type { MissionRecorder } from "../../lib/mission-recorder";
import type {
  MissionAudioClip,
  MissionAudioDevice,
  MissionPlayOutcome,
  MissionRecordListener,
  MissionRecordStart,
} from "./mission-voice.contract";

export type HostAudioDeviceDeps = {
  readonly recorder: MissionRecorder;
  /**
   * 마이크를 쓸 수 있는가 — 허용 `true`, 거부 · 제한 `false`, 조회가 안 되는 호스트 `null`(녹음기에 맡김). 아직 묻지 않았으면
   * 여기서 묻습니다(시스템 창).
   */
  readonly ensureMic: () => Promise<boolean | null>;
  readonly play: (url: string, onEnd: () => void) => MissionPlayOutcome;
  readonly stopPlayback: () => void;
};

export function createHostAudioDevice(deps: HostAudioDeviceDeps): MissionAudioDevice {
  let unlisten: (() => void) | null = null;
  // 녹음 시도 세대 — 시작을 기다리는 사이 버리기(그만두기 · 화면 떠남)가 오면 늦게 시작된 녹음을 바로 버립니다.
  let attempt = 0;
  const quiet = () => {
    unlisten?.();
    unlisten = null;
  };

  const startRecording = async (listener: MissionRecordListener): Promise<MissionRecordStart> => {
    attempt += 1;
    const mine = attempt;
    quiet();
    const allowed = await deps.ensureMic().catch(() => null);
    if (mine !== attempt) return "unavailable";
    if (allowed === false) return "denied";
    unlisten = deps.recorder.listen(listener.onTick, listener.onLimit);
    let result = await deps.recorder.start();
    if (result === "busy") {
      // 앞 녹음이 남아 있으면(화면을 급히 떠났다 돌아옴) 버리고 한 번만 다시 시작합니다.
      deps.recorder.cancel();
      result = await deps.recorder.start();
    }
    if (mine !== attempt) {
      if (result === "started") deps.recorder.cancel();
      return "unavailable";
    }
    if (result === "started") return "started";
    quiet();
    return result === "denied" ? "denied" : "unavailable";
  };

  const stopRecording = async (): Promise<MissionAudioClip | null> => {
    quiet();
    const clip = await deps.recorder.stop();
    return clip === null ? null : { uri: clip.path, seconds: clip.seconds };
  };

  return {
    startRecording,
    stopRecording,
    cancelRecording: () => {
      attempt += 1;
      quiet();
      deps.recorder.cancel();
    },
    play: deps.play,
    stopPlayback: deps.stopPlayback,
  };
}
