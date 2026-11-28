// 장면 몰입형 대화 화면(안 A)의 대화 기록 시트(⑪) — #705 대화 줄 그대로 + 머리의 자동 재생. 목표 시트는 `MissionGoalsSheet.tsx`.

import type { ReactNode } from "@lynx-js/react";

import mute from "@libitums/icons/lynx/mute";
import volume from "@libitums/icons/lynx/volume";
import { color } from "@libitums/design-tokens";

import { AppBottomSheet } from "../../components/app-bottom-sheet/AppBottomSheet";
import { useUiCopy } from "../../lib/ui-copy";
import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { missionTestIds as ids } from "./mission-test-ids";
import type { MissionPlayback } from "./mission-voice.contract";
import { MissionTalkLine } from "./MissionTalkLine";
import type { MissionInputMode, MissionLine } from "./roleplay-mission.contract";

import "./roleplay-mission-scene.css";

export type MissionLogSheetProps = {
  readonly lines: readonly MissionLine[];
  readonly avatar: { readonly name: string; readonly imageUrl: string | null };
  readonly playback: MissionPlayback;
  readonly autoPlay: boolean;
  readonly onToggleAutoPlay: () => void;
  readonly onReplay: (messageId: string) => void;
  readonly onSend: (text: string, inputMode: MissionInputMode, retryOf?: string) => void;
  readonly onClose: () => void;
};

/** 대화 기록 시트 — 상대 말풍선 · 내 말풍선 · 교정 카드 · 다시 듣기(#705 `MissionTalkLine`), 머리에 자동 재생 켜기/끄기. */
export function MissionLogSheet(props: MissionLogSheetProps): ReactNode {
  const copy = useMissionCopy();
  const ui = useUiCopy();
  const state = props.autoPlay ? ui.settings.optionState.on : ui.settings.optionState.off;
  return (
    <view data-testid={ids.logSheet}>
      <AppBottomSheet
        title={copy.scene.conversation}
        closeAccessibilityLabel={copy.scene.close}
        ondismiss={props.onClose}
      >
        <view className="mission-sheet-body">
          <view className="mission-sheet-head">
            <view
              className={`mission-autoplay${props.autoPlay ? " mission-autoplay-on" : ""}`}
              data-testid={ids.autoPlay}
              data-on={props.autoPlay ? "true" : "false"}
              accessibility-element={true}
              accessibility-traits="button"
              accessibility-label={`${copy.extra.voice.autoPlay}, ${state}`}
              bindtap={props.onToggleAutoPlay}
            >
              <svg
                className="mission-autoplay-icon"
                content={props.autoPlay ? volume : mute}
                current-color={props.autoPlay ? color.white : color.fg["neutral-muted"]}
              />
              <text
                className={`mission-autoplay-text${props.autoPlay ? " mission-autoplay-text-on" : ""}`}
              >
                {copy.extra.voice.autoPlay}
              </text>
            </view>
          </view>
          <scroll-view
            className="mission-sheet-scroll"
            scroll-orientation="vertical"
            scroll-bar-enable={false}
          >
            <view className="mission-log" data-testid={ids.log}>
              {props.lines.map((line) => (
                <MissionTalkLine
                  key={line.id}
                  line={line}
                  avatar={props.avatar}
                  playback={props.playback}
                  onReplay={props.onReplay}
                  onSend={props.onSend}
                />
              ))}
            </view>
          </scroll-view>
        </view>
      </AppBottomSheet>
    </view>
  );
}
