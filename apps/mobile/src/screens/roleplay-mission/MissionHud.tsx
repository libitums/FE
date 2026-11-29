import type { ReactNode } from "@lynx-js/react";

import arrowDown03 from "@libitums/icons/lynx/arrow-down-03";
import arrowLeft03 from "@libitums/icons/lynx/arrow-left-03";
import message from "@libitums/icons/lynx/message";
import tick from "@libitums/icons/lynx/tick";
import time from "@libitums/icons/lynx/time";
import { color } from "@libitums/design-tokens";
import { RoundButton } from "@libitums/ui-lynx/round-button";

import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { goalTallyOf, nextGoalOf } from "./mission-scene";
import { missionTestIds as ids } from "./mission-test-ids";
import type { MissionGoalState } from "./roleplay-mission.contract";

import "./roleplay-mission-scene.css";

export type MissionHudProps = {
  readonly goals: readonly MissionGoalState[];
  readonly turnsLeft: number;
  /** 필수 목표를 다 이뤘다 — 턴 알약이 주황 「n turns · Mission success」. */
  readonly success: boolean;
  /** 판이 닫혔으면 턴 알약 대신 서는 끝 글(「Out of turns」 · 「Mission complete!」). */
  readonly endedLabel: string | null;
  /** 대화 기록 줄 수 — 기록 단추의 낭독. */
  readonly logLines: number;
  /** 「Mission success!」 카드를 닫은 뒤 HUD 오른쪽의 끝내기 알약. 없으면 `null`. */
  readonly onFinish: (() => void) | null;
  readonly finishEnabled: boolean;
  readonly onQuit: () => void;
  readonly onLog: () => void;
  /** 목표 점을 누르면 목표 체크리스트 시트. */
  readonly onGoals: () => void;
  /** 목표 토스트가 서 있는 동안 Next 줄을 비웁니다(같은 자리). */
  readonly hideNext: boolean;
};

function GoalDot({ goal }: { readonly goal: MissionGoalState }) {
  const kind = goal.required ? "required" : "optional";
  return (
    <view
      className={`mission-hud-dot mission-hud-dot-${kind}${goal.done ? " mission-hud-dot-done" : ""}`}
      data-testid={ids.goalDot(goal.id)}
      data-done={goal.done ? "true" : "false"}
    >
      {goal.done ? (
        <svg className="mission-hud-dot-icon" content={tick} current-color={color.white} />
      ) : null}
    </view>
  );
}

/**
 * 대화 화면의 작은 HUD입니다(안 A) — 그만두기 · 목표 점(필수 ● | 선택 ○, 이루면 주황 체크) + 「n/필수 수」 · 남은 턴 알약 · (성공 뒤)
 * 끝내기 · 대화 기록 단추, 그 아래 「Next · 다음 목표 · Required」 한 줄. 목표 글 목록 · 제목 · 자동 재생 토글은 걷었습니다 —
 * 목표 글 전체는 점을 누르면 여는 목표 체크리스트 시트와 Next 줄이, 자동 재생은 대화 기록 시트 머리가 맡습니다.
 */
export function MissionHud({
  goals,
  turnsLeft,
  success,
  endedLabel,
  logLines,
  onFinish,
  finishEnabled,
  onQuit,
  onLog,
  onGoals,
  hideNext,
}: MissionHudProps): ReactNode {
  const copy = useMissionCopy();
  const tally = goalTallyOf(goals);
  const next = endedLabel === null && !hideNext ? nextGoalOf(goals) : null;
  const required = goals.filter((goal) => goal.required);
  const optional = goals.filter((goal) => !goal.required);
  // 성공 확정이면 알약이 주황 면 — 글은 남은 턴만 두고(「· Mission success」까지 쓰면 390 폭에서 대화 기록 단추를 밀어냄),
  // 성공 표시는 낭독 이름에 붙입니다.
  const turns = endedLabel ?? copy.turnLimit(turnsLeft);
  const turnsSpoken =
    endedLabel ??
    (success
      ? `${copy.turnsLeft(turnsLeft)}, ${copy.extra.success.mark}`
      : copy.turnsLeft(turnsLeft));
  return (
    <view className="mission-hud">
      <view className="mission-hud-row">
        <view className="mission-hud-round" data-testid={ids.talkQuit}>
          <RoundButton
            accessibilityLabel={copy.quit}
            icon={arrowLeft03}
            variant="overlay"
            size="l"
            bindtap={onQuit}
          />
        </view>
        <view
          className="mission-hud-pill"
          data-testid={ids.goals}
          accessibility-element={true}
          accessibility-traits="button"
          accessibility-label={copy.scene.openGoals(tally.done, tally.required)}
          bindtap={onGoals}
        >
          {required.map((goal) => (
            <GoalDot key={goal.id} goal={goal} />
          ))}
          {optional.length === 0 ? null : <view className="mission-hud-divider" />}
          {optional.map((goal) => (
            <GoalDot key={goal.id} goal={goal} />
          ))}
          <text className="mission-hud-pill-text">
            {`${String(tally.done)}/${String(tally.required)}`}
          </text>
          <svg
            className="mission-hud-pill-icon"
            content={arrowDown03}
            current-color={color.white}
          />
        </view>
        <view
          className={`mission-hud-pill mission-hud-turns${success && endedLabel === null ? " mission-hud-pill-success" : ""}`}
          data-testid={ids.turnsLeft}
          data-success={success ? "true" : "false"}
          accessibility-element={true}
          accessibility-label={turnsSpoken}
        >
          <svg className="mission-hud-pill-icon" content={time} current-color={color.white} />
          <text className="mission-hud-pill-text mission-hud-turns-text" text-maxline="1">
            {turns}
          </text>
        </view>
        <view className="mission-hud-gap" />
        <view className="mission-hud-round" data-testid={ids.logButton}>
          <RoundButton
            accessibilityLabel={copy.scene.conversationSpoken(logLines)}
            icon={message}
            variant="overlay"
            size="l"
            bindtap={onLog}
          />
        </view>
      </view>
      {next === null && onFinish === null ? null : (
        // 둘째 줄 — 다음 목표, 오른쪽 끝에 성공 뒤 끝내기 알약(윗줄은 턴 알약 · 기록 단추로 폭이 다 찹니다).
        <view className="mission-hud-next-row">
          {next === null ? null : (
            <text className="mission-hud-next" data-testid={ids.nextGoal} text-maxline="2">
              {`${copy.scene.next} · ${next.label.en}`}
              <text className="mission-hud-next-tag">
                {` · ${next.required ? copy.required : copy.optional}`}
              </text>
            </text>
          )}
          <view className="mission-hud-gap" />
          {onFinish === null ? null : (
            <text
              className={`mission-hud-pill mission-hud-pill-text mission-hud-finish${finishEnabled ? "" : " mission-hud-disabled"}`}
              data-testid={ids.finishButton}
              data-enabled={finishEnabled ? "true" : "false"}
              accessibility-traits={finishEnabled ? "button" : "disabled"}
              bindtap={finishEnabled ? onFinish : undefined}
            >
              {copy.extra.success.finish}
            </text>
          )}
        </view>
      )}
    </view>
  );
}
