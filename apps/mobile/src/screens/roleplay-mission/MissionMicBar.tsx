import type { ReactNode } from "@lynx-js/react";

import arrowUp from "@libitums/icons/lynx/arrow-up";
import keyboard from "@libitums/icons/lynx/keyboard";
import light from "@libitums/icons/lynx/light";
import mic from "@libitums/icons/lynx/mic";
import stop from "@libitums/icons/lynx/stop";
import { color } from "@libitums/design-tokens";

import { useUiCopy } from "../../lib/ui-copy";
import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import type { MissionMicMode } from "./mission-mic";
import { missionTestIds as ids } from "./mission-test-ids";

import "./roleplay-mission-scene.css";
import "./roleplay-mission-turn.css";

type SideButtonProps = {
  readonly testId: string;
  readonly icon: string;
  readonly label: string;
  readonly spoken: string;
  readonly enabled: boolean;
  readonly badge?: number;
  readonly onTap: () => void;
};

/** 큰 마이크 양옆의 작은 둥근 단추(52) + 아래 이름. */
function SideButton({ testId, icon, label, spoken, enabled, badge, onTap }: SideButtonProps) {
  return (
    <view className={`mission-bar-slot${enabled ? "" : " mission-bar-disabled"}`}>
      <view
        className="mission-bar-side"
        data-testid={testId}
        data-enabled={enabled ? "true" : "false"}
        accessibility-element={true}
        accessibility-traits={enabled ? "button" : "disabled"}
        accessibility-label={spoken}
        bindtap={enabled ? onTap : undefined}
      >
        <svg className="mission-bar-side-icon" content={icon} current-color={color.white} />
        {badge === undefined ? null : (
          <text className="mission-bar-badge" accessibility-elements-hidden={true}>
            {String(badge)}
          </text>
        )}
      </view>
      <text className="mission-bar-label" accessibility-elements-hidden={true}>
        {label}
      </text>
    </view>
  );
}

export type MissionMicBarProps = {
  /** 내 차례이고 남은 턴이 있고 상대가 말하지 않을 때. 아니면 마이크 · Type이 잠깁니다(녹음 중 멈춤은 됩니다). */
  readonly enabled: boolean;
  /** 상대 차례(말하는 중 · 생각하는 중) — 마이크가 회색 면으로 잠깁니다(차례 띠, 사용자 결정 2026-11-30). */
  readonly locked: boolean;
  /** 내 차례 — 마이크 고리가 진해지고 빛납니다. 줄인 동작이면 번지는 고리는 서지 않습니다. */
  readonly glow: boolean;
  readonly reducedMotion: boolean;
  /** 마이크 낭독 뒤에 붙는 남은 턴(「10 turns left」 · 「last turn」). 없으면 `null`. */
  readonly turnsSpoken: string | null;
  readonly micMode: MissionMicMode;
  readonly transcribing: boolean;
  readonly micUsable: boolean;
  readonly hintsLeft: number;
  readonly canHint: boolean;
  /** 마이크 위 한 줄(녹음 시간 · 받아 적는 중 · 실패 안내). */
  readonly note: string | null;
  /** 받아 적은 글 확인 — 있으면 확인 상자와 Try again · Send · Edit 줄이 단추 줄을 대신합니다. */
  readonly heard: { readonly text: string; readonly check: string } | null;
  readonly bottomInset: number;
  readonly onMic: () => void;
  readonly onHint: () => void;
  readonly onType: () => void;
  readonly onHeardSend: () => void;
  readonly onHeardEdit: () => void;
};

/**
 * 말하기 우선 단추 줄입니다(안 A, 입력 2번) — 가운데 큰 마이크(76, 주색 면 · 옅은 주색 고리 → 녹음 중 멈춤 · 진한 고리) · 왼쪽 Hint(남은 수
 * 배지) · 오른쪽 Type(글로 쓰기 모드). 받아 적은 글을 확인할 때는 점선 상자에 글을 크게 보이고 Try again · Send · Edit로 바뀝니다.
 */
export function MissionMicBar(props: MissionMicBarProps): ReactNode {
  const { enabled, micMode, transcribing, micUsable, hintsLeft, canHint, note, heard } = props;
  const { locked, glow, turnsSpoken } = props;
  const copy = useMissionCopy();
  const ui = useUiCopy();
  const recording = micMode === "stop";
  const micEnabled = recording || (enabled && !transcribing && micUsable);
  const busy = recording || transcribing;
  const micSpoken =
    micMode === "stop"
      ? ui.roleplayStory.stop
      : micMode === "tryAgain"
        ? ui.speaking.tryAgain
        : turnsSpoken === null
          ? ui.roleplayStory.speak
          : `${ui.roleplayStory.speak}, ${turnsSpoken}`;
  const micLook = recording
    ? " mission-bar-mic-listening"
    : locked
      ? " mission-bar-mic-locked"
      : glow && micEnabled
        ? " mission-bar-mic-glow"
        : "";
  const glowing = !recording && !locked && glow && micEnabled;
  const micLabel =
    micMode === "stop"
      ? copy.scene.tapToStop
      : micMode === "tryAgain"
        ? ui.speaking.tryAgain
        : copy.scene.tapToSpeak;
  return (
    <view
      className="mission-bar"
      data-testid={ids.micBar}
      style={{ paddingBottom: `${String(Math.max(props.bottomInset, 16) + 16)}px` }}
    >
      {heard === null ? null : (
        <view className="mission-heard" flatten={false}>
          <text className="mission-heard-check" data-testid={ids.heardCheck}>
            {heard.check}
          </text>
          <text className="mission-heard-text" data-testid={ids.heardText}>
            {heard.text}
          </text>
        </view>
      )}
      {heard !== null || note === null ? null : (
        <text className="mission-bar-note" data-testid={ids.composerNote}>
          {note}
        </text>
      )}
      {heard === null ? (
        <view className="mission-bar-row">
          <SideButton
            testId={ids.hintButton}
            icon={light}
            label={copy.scene.hint}
            spoken={copy.scene.hintSpoken(hintsLeft)}
            enabled={canHint && !busy}
            badge={hintsLeft}
            onTap={props.onHint}
          />
          <view className="mission-bar-slot mission-bar-slot-main">
            <view
              className={`mission-bar-mic${micLook}${micEnabled || locked ? "" : " mission-bar-disabled"}`}
              data-testid={ids.mic}
              data-enabled={micEnabled ? "true" : "false"}
              data-glow={glowing ? "true" : "false"}
              data-listening={recording ? "true" : "false"}
              data-transcribing={transcribing ? "true" : "false"}
              data-mode={micMode}
              accessibility-element={true}
              accessibility-traits={micEnabled ? "button" : "disabled"}
              accessibility-label={micSpoken}
              bindtap={micEnabled ? props.onMic : undefined}
            >
              {glowing && !props.reducedMotion ? (
                <view className="mission-bar-mic-pulse" data-testid={ids.micPulse} />
              ) : null}
              <view className="mission-bar-mic-core">
                <svg
                  className="mission-bar-mic-icon"
                  content={recording ? stop : mic}
                  current-color={color.white}
                />
              </view>
            </view>
            <text
              className={`mission-bar-label${micEnabled ? "" : " mission-bar-disabled"}`}
              accessibility-elements-hidden={true}
            >
              {micLabel}
            </text>
          </view>
          <SideButton
            testId={ids.typeButton}
            icon={keyboard}
            label={copy.scene.type}
            spoken={copy.scene.typeSpoken}
            enabled={enabled && !busy}
            onTap={props.onType}
          />
        </view>
      ) : (
        <view className="mission-bar-row">
          <SideButton
            testId={ids.heardRetry}
            icon={mic}
            label={ui.speaking.tryAgain}
            spoken={ui.speaking.tryAgain}
            enabled={micEnabled}
            onTap={props.onMic}
          />
          <view className="mission-bar-slot mission-bar-slot-main">
            <view
              className={`mission-bar-mic${enabled ? "" : " mission-bar-disabled"}`}
              data-testid={ids.heardSend}
              data-enabled={enabled ? "true" : "false"}
              accessibility-element={true}
              accessibility-traits={enabled ? "button" : "disabled"}
              accessibility-label={copy.send}
              bindtap={enabled ? props.onHeardSend : undefined}
            >
              <view className="mission-bar-mic-core">
                <svg
                  className="mission-bar-mic-icon"
                  content={arrowUp}
                  current-color={color.white}
                />
              </view>
            </view>
            <text className="mission-bar-label" accessibility-elements-hidden={true}>
              {copy.send}
            </text>
          </view>
          <SideButton
            testId={ids.heardEdit}
            icon={keyboard}
            label={copy.scene.edit}
            spoken={copy.scene.edit}
            enabled={enabled}
            onTap={props.onHeardEdit}
          />
        </view>
      )}
    </view>
  );
}
