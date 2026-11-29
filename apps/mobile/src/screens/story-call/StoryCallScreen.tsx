import { useEffect, useReducer, useRef } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import { color } from "@libitums/design-tokens";
import arrowLeft03 from "@libitums/icons/lynx/arrow-left-03";
import phone from "@libitums/icons/lynx/phone";
import { Avatar } from "@libitums/ui-lynx/avatar";
import { Button } from "@libitums/ui-lynx/button";
import { resolveReducedMotion, useMotion } from "@libitums/ui-lynx/motion";
import { RoundButton } from "@libitums/ui-lynx/round-button";

import { readingOf } from "../../lib/romanization-display";
import { lightStatusBarIcons } from "../../lib/status-bar-icons";
import { useAudioCue } from "../../lib/use-audio-cue";
import { useUiCopy } from "../../lib/ui-copy";
import { useScreenBack } from "../../lib/use-back-handler";
import { STORY_CALL_CONNECT_MS, formatCallClock } from "./story-call";
import {
  initialStoryCallPlayer,
  storyCallHoldRunning,
  storyCallPlayerReducer,
  storyCallVoiceOn,
} from "./story-call-player";
import { storyCallTestIds as ids, type StoryCallScreenProps } from "./story-call.contract";
import { StoryCallControls } from "./StoryCallControls";
import { CallLine, readingLine, storyCallStageLabel } from "./StoryCallLine";

import "./story-call.css";

// 전화 막간 화면입니다(ADR-0088 D6). 수신(이니셜 · 물결 · Answer) → 통화(이름 · 시계 · 가운데 대사 한 줄) → 끊김(시간 ·
// `call_end` 지문 · Finish story). 짙은 면이 띠까지 덮으므로 밝은 아이콘 표지를 답니다.
// 줄은 읽는 시간과 그 줄의 소리가 둘 다 끝나야 넘어가고, 대사 면 탭 · Previous · Pause · Mute · End로 직접 다룹니다(QA I6-1 · I6-2).
export function StoryCallScreen({
  insets,
  call,
  onComplete,
  onExit,
  romanization = "hidden",
}: StoryCallScreenProps): ReactNode {
  const uiCopy = useUiCopy();
  const copy = uiCopy.storyCall;
  const [player, dispatch] = useReducer(
    storyCallPlayerReducer(call.lines.length, (line) => call.lines[line - 1]?.audioSource != null),
    initialStoryCallPlayer,
  );
  const { phase, shown } = player;
  const [seconds, setSeconds] = useReducer((s: number) => s + 1, 0);
  const completed = useRef(false);
  const reducedMotion = resolveReducedMotion(undefined, useMotion());
  const current = call.lines[shown - 1];

  // 지금 줄의 소리 — 줄에 설 때마다(`take`) 처음부터 틀고, 멈춤 · 소리 끔 · 끊김 · 나가기에 멈춥니다. 끝나면 넘김을 허락합니다.
  useAudioCue(
    storyCallVoiceOn(player) && current?.audioSource != null
      ? {
          key: `${shown}:${player.take}`,
          source: current.audioSource,
          onFinished: () => dispatch({ type: "voiceFinished" }),
        }
      : null,
  );

  // 지금 줄의 머무는 시간 — 멈추면 걸지 않고, 줄이 바뀌거나 이어 가면 새로 겁니다.
  const holdRunning = storyCallHoldRunning(player);
  useEffect(() => {
    if (!holdRunning) return undefined;
    const ms = current === undefined ? STORY_CALL_CONNECT_MS : current.holdMs;
    const timer = setTimeout(() => dispatch({ type: "holdElapsed" }), ms);
    return () => clearTimeout(timer);
    // 지금 줄(`current`)은 `shown`에서 나옵니다 — 줄 · 회차 · 멈춤이 바뀔 때만 다시 겁니다.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [holdRunning, shown, player.take]);
  const clockRunning = phase === "active" && !player.paused;
  useEffect(() => {
    if (!clockRunning) return undefined;
    const tick = setInterval(() => setSeconds(), 1000);
    return () => clearInterval(tick);
  }, [clockRunning]);

  const handleExit = () => {
    "background only";
    onExit();
  };
  useScreenBack(handleExit);

  // 프로필 그림은 Avatar 최대(96)보다 크게 그립니다 — 수신 136 · 통화 104. 그림이 없으면 이니셜 Avatar(xl)입니다.
  const avatar = (size: "hero" | "large") => (
    <view className={`story-call-avatar story-call-avatar-${size}`}>
      {(phase === "incoming" || (phase === "active" && current?.kind === "caller")) &&
      !reducedMotion ? (
        <view className="story-call-ring" />
      ) : null}
      {call.counterpartAvatarUrl === null ? (
        <Avatar name={call.counterpart} size="xl" accessibility="hidden" />
      ) : (
        <image
          className={`story-call-photo story-call-photo-${size}`}
          data-testid={ids.photo}
          src={call.counterpartAvatarUrl}
          mode="aspectFill"
        />
      )}
    </view>
  );

  return (
    <view className="story-call" data-testid={ids.screen} data-statusbar={lightStatusBarIcons}>
      {call.backgroundUrl === null ? null : (
        <image className="story-call-image" src={call.backgroundUrl} mode="aspectFill" />
      )}
      <view className={`story-call-shade${phase === "active" ? " story-call-shade-deep" : ""}`} />
      <view
        className="story-call-safe"
        style={{ paddingTop: `${insets.top}px`, paddingBottom: `${insets.bottom + 24}px` }}
      >
        <view className="story-call-header" data-testid={ids.back}>
          <RoundButton
            accessibilityLabel={copy.back}
            icon={arrowLeft03}
            variant="neutral"
            size="xl"
            bindtap={handleExit}
          />
        </view>

        {phase === "incoming" ? (
          <view className="story-call-body" data-testid={ids.incoming}>
            <text className="story-call-caption">{copy.incoming}</text>
            {avatar("hero")}
            <text className="story-call-name-l">{call.counterpart}</text>
            <view className="story-call-spacer" />
            <view
              className="story-call-answer"
              data-testid={ids.answer}
              accessibility-element={true}
              accessibility-label={copy.answer}
              accessibility-traits="button"
              bindtap={() => {
                "background only";
                dispatch({ type: "answer" });
              }}
            >
              <svg className="story-call-answer-icon" content={phone} current-color={color.white} />
            </view>
            <text className="story-call-answer-label">{copy.answer}</text>
          </view>
        ) : null}

        {phase === "active" ? (
          <view className="story-call-body" data-testid={ids.active}>
            {avatar("large")}
            <text className="story-call-name">{call.counterpart}</text>
            <text className="story-call-clock" data-testid={ids.clock}>
              {formatCallClock(seconds)}
            </text>
            <view
              className="story-call-stage"
              data-testid={ids.next}
              accessibility-element={true}
              accessibility-label={storyCallStageLabel({
                line: current,
                me: copy.me,
                connecting: copy.connecting,
                nextLine: copy.nextLine,
                reading:
                  current === undefined || romanization !== "shown"
                    ? null
                    : readingOf(current.text.ko, current.text.roman),
              })}
              accessibility-traits="button"
              bindtap={() => {
                "background only";
                dispatch({ type: "next" });
              }}
            >
              {current === undefined ? (
                <text className="story-call-connecting">{copy.connecting}</text>
              ) : (
                <CallLine
                  line={current}
                  me={copy.me}
                  romanization={romanization}
                  pronunciation={uiCopy.readAloud.pronunciation}
                />
              )}
            </view>
            <StoryCallControls
              copy={copy}
              paused={player.paused}
              muted={player.muted}
              onPrevious={() => dispatch({ type: "previous" })}
              onTogglePause={() => dispatch({ type: "togglePause" })}
              onToggleMute={() => dispatch({ type: "toggleMute" })}
              onEnd={() => dispatch({ type: "end" })}
            />
          </view>
        ) : null}

        {phase === "ended" ? (
          <view className="story-call-body" data-testid={ids.ended}>
            {avatar("large")}
            <text className="story-call-name">{call.counterpart}</text>
            <text className="story-call-ended">{copy.callEnded(formatCallClock(seconds))}</text>
            <view className="story-call-stage">
              {call.end === null ? null : (
                <view className="story-call-line">
                  <text className="story-call-end-text" data-testid={ids.endText}>
                    {call.end.ko}
                  </text>
                  {readingLine(
                    call.end,
                    romanization,
                    uiCopy.readAloud.pronunciation,
                    "story-call-end-roman",
                  )}
                  {call.end.en === "" ? null : (
                    <text className="story-call-line-en">{call.end.en}</text>
                  )}
                </view>
              )}
            </view>
            <view className="story-call-finish" data-testid={ids.finish}>
              <Button
                label={copy.finish}
                variant="brand"
                size="xl"
                width="fill"
                bindtap={() => {
                  "background only";
                  if (completed.current) return;
                  // oxlint-disable-next-line react/immutability -- 완료를 한 번만 올리는 표식입니다(렌더와 무관).
                  completed.current = true;
                  onComplete();
                }}
              />
            </view>
          </view>
        ) : null}
      </view>
    </view>
  );
}
