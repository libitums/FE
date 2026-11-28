// 장면 몰입형 대화 화면(안 A)의 작은 부품 — 장면 그림 · 직전 내 말 한 줄(+ 접힌 교정 표) · 목표 토스트 · 채점 막.

import type { ReactNode } from "@lynx-js/react";

import check from "@libitums/icons/lynx/tick";
import cross from "@libitums/icons/lynx/cross";
import { color } from "@libitums/design-tokens";

import { useUiCopy } from "../../lib/ui-copy";
import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { UnsentMessage } from "../messenger-chat/ChatDelivery";
import type { MissionSceneArt } from "./mission-scene";
import { missionTestIds as ids } from "./mission-test-ids";
import type { MissionGoalState, MissionInputMode, MissionLine } from "./roleplay-mission.contract";

import "./roleplay-mission-scene.css";

/**
 * 장면 그림을 화면 전체에 깝니다 — 위 · 아래 그늘(HUD · 단추 줄 글자가 읽히게). 그림은 `zoom`배 상자에 `aspectFill`로 채우고
 * 가로 가운데 · 세로 `shiftY` 자리로 잘라 상대 얼굴~계산대가 위 절반에 오게 합니다. 그림이 없으면 짙은 바탕만.
 */
export function MissionSceneArtLayer({ art }: { readonly art: MissionSceneArt | null }): ReactNode {
  const extra = art === null ? 0 : (art.zoom - 1) * 100;
  return (
    <view
      className="mission-scene-art"
      data-testid={ids.sceneArt}
      accessibility-elements-hidden={true}
    >
      {art === null ? null : (
        <image
          className="mission-scene-image"
          src={art.imageUrl}
          mode="aspectFill"
          style={{
            width: `${String(100 + extra)}%`,
            height: `${String(100 + extra)}%`,
            left: `${String(-extra / 2)}%`,
            top: `${String(-extra * art.shiftY)}%`,
          }}
        />
      )}
      <view className="mission-scene-shade-top" />
      <view className="mission-scene-shade-bottom" />
    </view>
  );
}

export type MissionMyLineProps = {
  readonly line: Extract<MissionLine, { kind: "me" }>;
  /** 교정 카드가 펼쳐져 있나 — 표가 눌린 모양이 됩니다. */
  readonly feedbackOpen: boolean;
  readonly onToggleFeedback: () => void;
  readonly onRetry: (text: string, inputMode: MissionInputMode, retryOf: string) => void;
};

/** 계산대 위 오른쪽의 직전 내 말(주황 한 줄) — 옆에 접힌 교정 표(MORE NATURAL 초록 / FIX · IN KOREAN 빨강), 보내지 못했으면 다시 보내기. */
export function MissionMyLine({
  line,
  feedbackOpen,
  onToggleFeedback,
  onRetry,
}: MissionMyLineProps): ReactNode {
  const ui = useUiCopy();
  const titles = ui.messengerChat.feedback.titles;
  if (line.failed) {
    return (
      <view className="mission-my-row" data-testid={ids.myLine}>
        <UnsentMessage
          ko={line.ko}
          speaker={ui.roleplayStory.me}
          onOpen={() => onRetry(line.ko, line.inputMode, line.id)}
        />
      </view>
    );
  }
  const correction = line.correction;
  const better = correction?.kind === "better";
  return (
    <view className="mission-my-row" data-testid={ids.myLine}>
      {correction === null ? null : (
        <view
          className={`mission-feedback-tag mission-feedback-tag-${better ? "better" : "fix"}${feedbackOpen ? " mission-feedback-tag-open" : ""}`}
          data-testid={ids.feedbackTag}
          data-kind={correction.kind}
          data-open={feedbackOpen ? "true" : "false"}
          accessibility-element={true}
          accessibility-traits="button"
          accessibility-label={titles[correction.kind]}
          bindtap={onToggleFeedback}
        >
          <view
            className={`mission-feedback-tag-mark mission-feedback-tag-mark-${better ? "better" : "fix"}`}
          >
            <svg
              className="mission-feedback-tag-icon"
              content={better ? check : cross}
              current-color={better ? color.white : color.feedback.incorrect}
            />
          </view>
          <text className="mission-feedback-tag-text">{titles[correction.kind]}</text>
        </view>
      )}
      <text
        className="mission-my-line"
        accessibility-label={`${ui.roleplayStory.me}: ${line.ko}`}
        text-maxline="2"
      >
        {line.ko}
      </text>
    </view>
  );
}

/** HUD 아래로 내려오는 흰 알약 — 「GOAL DONE · REQUIRED」 + 목표 글(2초 뒤 걷음은 화면이 맡음). */
export function MissionGoalToast({ goal }: { readonly goal: MissionGoalState }): ReactNode {
  const copy = useMissionCopy();
  const tag = `${copy.scene.goalDone} · ${goal.required ? copy.required : copy.optional}`;
  return (
    <view className="mission-toast-row">
      <view
        className="mission-toast"
        data-testid={ids.goalToast}
        accessibility-element={true}
        accessibility-label={`${tag}: ${goal.label.en}`}
      >
        <view className="mission-toast-mark">
          <svg className="mission-toast-icon" content={check} current-color={color.white} />
        </view>
        <view className="mission-toast-body">
          <text className="mission-toast-tag">{tag}</text>
          <text className="mission-toast-label" text-maxline="2">
            {goal.label.en}
          </text>
        </view>
      </view>
    </view>
  );
}

/** 끝 · 채점 상태 — 채점 중이면 장면 위 짙은 막 가운데 상자, 끝(턴 소진 등)이면 자막 아래 작은 알약. */
export function MissionStatus({
  grading,
  title,
  body,
}: {
  readonly grading: boolean;
  readonly title: string;
  readonly body: string | null;
}): ReactNode {
  if (!grading) {
    return (
      <view className="mission-status-row">
        <text className="mission-status-pill" data-testid={ids.status}>
          {title}
        </text>
      </view>
    );
  }
  return (
    <view className="mission-grading-veil">
      <view
        className="mission-grading-box"
        data-testid={ids.status}
        accessibility-element={true}
        accessibility-label={body === null ? title : `${title} ${body}`}
      >
        <text className="mission-grading-title">{title}</text>
        {body === null ? null : <text className="mission-grading-body">{body}</text>}
      </view>
    </view>
  );
}
