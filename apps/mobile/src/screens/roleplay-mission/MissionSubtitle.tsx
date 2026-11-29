import { useEffect } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import audioWaves from "@libitums/icons/lynx/audio-waves";
import volume from "@libitums/icons/lynx/volume";
import { color } from "@libitums/design-tokens";

import { announce } from "../../lib/accessibility";
import { useUiCopy } from "../../lib/ui-copy";
import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { sceneReplayLineOf } from "./mission-scene";
import { missionTestIds as ids } from "./mission-test-ids";
import type { MissionPlayback } from "./mission-voice.contract";
import type { MissionLine } from "./roleplay-mission.contract";

import "./roleplay-mission-scene.css";
import "./roleplay-mission-turn.css";

export type MissionSubtitleProps = {
  readonly name: string;
  /** 마지막 상대역 묶음(`sceneLinesOf`). */
  readonly theirs: readonly Extract<MissionLine, { kind: "them" }>[];
  /** 받는 중인 말풍선 글 — 있으면 묶음 대신 흐르는 대로 섭니다. */
  readonly streaming: readonly string[];
  /** 답을 기다리는 중(받은 글이 아직 없음) — 이름표 + 점 셋. */
  readonly typing: boolean;
  readonly playback: MissionPlayback;
  /** 한국어만 — 받아 적은 글 확인 · 카드 · 글로 쓰기 모드에서 자막을 접습니다. */
  readonly compact: boolean;
  /** 녹음 중 — 질문을 보며 답하도록 흐리게 남깁니다. */
  readonly dim: boolean;
  /** 상대 차례(말하는 중 · 생각하는 중) — 상자 테를 주황으로 강조합니다(차례 띠, 시안 C). */
  readonly speaking: boolean;
  readonly onReplay: (messageId: string) => void;
};

/**
 * 계산대 위 자막 상자(비주얼노블)입니다 — 주황 이름표(재생 중이면 물결) · 한국어(크게) · 번역 · 다시 듣기. 답을 기다리는 동안은
 * 같은 자리에 점 셋(낭독 「… is typing」), 받는 중이면 흐르는 글. 새 상대역 말은 화면 읽기 프로그램에 한 번 낭독합니다(live region 몫).
 */
export function MissionSubtitle({
  name,
  theirs,
  streaming,
  typing,
  playback,
  compact,
  dim,
  speaking,
  onReplay,
}: MissionSubtitleProps): ReactNode {
  const copy = useMissionCopy();
  const ui = useUiCopy();
  const replay = sceneReplayLineOf(theirs);
  const messageId = replay?.messageId ?? null;
  const playing = messageId !== null && playback.key === messageId && playback.status === "playing";
  // 합성 중 · 재생 중이면 다시 듣기 단추가 멈춤을 맡습니다(멈추면 마이크가 풀림, 사용자 결정 2026-11-30).
  const sounding = messageId !== null && playback.key === messageId && playback.status !== "idle";
  const shown =
    streaming.length > 0
      ? streaming.map((ko, index) => ({ id: `streaming-${String(index)}`, ko, translation: null }))
      : theirs;
  const lastId = theirs[theirs.length - 1]?.id ?? null;
  const spoken = theirs.map((line) => line.ko).join(" ");
  useEffect(() => {
    if (lastId !== null && spoken !== "") announce(`${name}: ${spoken}`);
  }, [lastId, spoken, name]);

  return (
    <view
      className={`mission-subtitle${dim ? " mission-subtitle-dim" : ""}${speaking ? " mission-subtitle-speaking" : ""}`}
      data-testid={ids.subtitle}
      data-speaking={speaking ? "true" : "false"}
      data-compact={compact ? "true" : "false"}
    >
      <view className="mission-subtitle-name">
        <text className="mission-subtitle-name-text">{name}</text>
        {playing ? (
          <svg
            className="mission-subtitle-name-icon"
            content={audioWaves}
            current-color={color.white}
          />
        ) : null}
      </view>
      {typing && streaming.length === 0 ? (
        <view
          className="mission-subtitle-dots"
          data-testid={ids.typing}
          accessibility-element={true}
          accessibility-label={copy.typing(name)}
        >
          <view className="mission-subtitle-dot" />
          <view className="mission-subtitle-dot" />
          <view className="mission-subtitle-dot mission-subtitle-dot-faint" />
        </view>
      ) : (
        <view className="mission-subtitle-row">
          <view
            className="mission-subtitle-text"
            flatten={false}
            accessibility-element={true}
            accessibility-label={`${name}: ${shown.map((line) => line.ko).join(" ")}`}
          >
            {shown.map((line) => (
              <view key={line.id} className="mission-subtitle-line">
                <text
                  className={`mission-subtitle-ko${compact ? " mission-subtitle-ko-compact" : ""}`}
                >
                  {line.ko}
                </text>
                {compact || line.translation === null ? null : (
                  <text className="mission-subtitle-translation">{line.translation}</text>
                )}
              </view>
            ))}
          </view>
          {replay === null || messageId === null ? null : (
            <view
              className={`mission-subtitle-replay${playing ? " mission-subtitle-replay-playing" : ""}`}
              data-testid={ids.subtitleReplay}
              data-play={playback.key === messageId ? playback.status : "idle"}
              accessibility-element={true}
              accessibility-traits="button"
              accessibility-label={sounding ? ui.roleplayStory.stop : copy.extra.voice.replay}
              bindtap={() => onReplay(messageId)}
            >
              <svg
                className="mission-subtitle-replay-icon"
                content={volume}
                current-color={color.white}
              />
            </view>
          )}
        </view>
      )}
    </view>
  );
}
