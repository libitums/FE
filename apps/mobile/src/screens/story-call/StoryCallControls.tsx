import type { ReactNode } from "@lynx-js/react";

import { color } from "@libitums/design-tokens";
import mute from "@libitums/icons/lynx/mute";
import pause from "@libitums/icons/lynx/pause";
import phone from "@libitums/icons/lynx/phone";
import play from "@libitums/icons/lynx/play";
import previous from "@libitums/icons/lynx/previous";
import volume from "@libitums/icons/lynx/volume";

import { storyCallTestIds as ids, type StoryCallCopy } from "./story-call.contract";

// 통화 단추 넷(QA I6-2 — 장식이던 음소거 · 스피커 · 끊기를 실제 단추로): 앞 줄 · 멈춤/이어 가기 · 대사 소리 끄기/켜기 ·
// 끊기. 켜진 상태(멈춤 · 소리 끔)는 흰 면 · 어두운 아이콘이고 이름이 바뀐 동작(Resume · Unmute)을 읽습니다.

type Control = {
  readonly testId: string;
  readonly label: string;
  readonly icon: string;
  readonly tone: "plain" | "on" | "end";
  readonly run: () => void;
};

function ControlButton({ testId, label, icon, tone, run }: Control): ReactNode {
  return (
    <view
      className="story-call-control"
      data-testid={testId}
      data-tone={tone}
      accessibility-element={true}
      accessibility-label={label}
      accessibility-traits="button"
      bindtap={() => {
        "background only";
        run();
      }}
    >
      <view className={`story-call-control-surface story-call-control-${tone}`}>
        <svg
          className={`story-call-control-icon${tone === "end" ? " story-call-control-icon-end" : ""}`}
          content={icon}
          current-color={tone === "on" ? color.gray[900] : color.white}
        />
      </view>
      <text className="story-call-control-label">{label}</text>
    </view>
  );
}

export function StoryCallControls({
  copy,
  paused,
  muted,
  onPrevious,
  onTogglePause,
  onToggleMute,
  onEnd,
}: {
  readonly copy: StoryCallCopy;
  readonly paused: boolean;
  readonly muted: boolean;
  readonly onPrevious: () => void;
  readonly onTogglePause: () => void;
  readonly onToggleMute: () => void;
  readonly onEnd: () => void;
}): ReactNode {
  const controls: readonly Control[] = [
    { testId: ids.previous, label: copy.previous, icon: previous, tone: "plain", run: onPrevious },
    {
      testId: ids.pause,
      label: paused ? copy.resume : copy.pause,
      icon: paused ? play : pause,
      tone: paused ? "on" : "plain",
      run: onTogglePause,
    },
    {
      testId: ids.mute,
      label: muted ? copy.unmute : copy.mute,
      icon: muted ? mute : volume,
      tone: muted ? "on" : "plain",
      run: onToggleMute,
    },
    { testId: ids.end, label: copy.end, icon: phone, tone: "end", run: onEnd },
  ];
  return (
    <view className="story-call-controls">
      {controls.map((control) => (
        <ControlButton key={control.testId} {...control} />
      ))}
    </view>
  );
}
