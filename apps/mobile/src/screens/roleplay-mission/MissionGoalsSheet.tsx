import type { ReactNode } from "@lynx-js/react";

import light from "@libitums/icons/lynx/light";
import tick from "@libitums/icons/lynx/tick";
import time from "@libitums/icons/lynx/time";
import { color } from "@libitums/design-tokens";
import { Button } from "@libitums/ui-lynx/button";

import { AppBottomSheet } from "../../components/app-bottom-sheet/AppBottomSheet";
import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { nextGoalOf } from "./mission-scene";
import { missionTestIds as ids } from "./mission-test-ids";
import type { MissionGoalState } from "./roleplay-mission.contract";

import "./roleplay-mission-goals-sheet.css";

export type MissionGoalsSheetProps = {
  /** 미션 이름(제목 아래). */
  readonly title: string;
  readonly goals: readonly MissionGoalState[];
  readonly turnsLeft: number;
  readonly hintsLeft: number;
  /** 필수를 다 이뤘다 — 맨 위 초록 띠 「Required complete」와 아래 끝내기 단추(⑮). */
  readonly requiredDone: boolean;
  /** 끝내기(성공 카드 · HUD Finish와 같은 동작). 판이 닫혔으면 `null`. */
  readonly onFinish: (() => void) | null;
  readonly finishEnabled: boolean;
  readonly onClose: () => void;
};

function GoalRow({
  goal,
  isNext,
}: {
  readonly goal: MissionGoalState;
  readonly isNext: boolean;
}): ReactNode {
  const copy = useMissionCopy();
  const state = goal.done ? "done" : isNext ? "next" : "todo";
  // 목표별 이룬 턴은 서버가 주지 않아 「Done」만 보입니다(「Turn n」은 데이터가 생기면).
  return (
    <view
      className={`mission-goals-row mission-goals-row-${state}`}
      data-testid={ids.goal(goal.id)}
      data-done={goal.done ? "true" : "false"}
      data-next={isNext ? "true" : "false"}
      accessibility-element={true}
      accessibility-label={
        isNext
          ? copy.scene.nextGoalSpoken(goal.label.en)
          : copy.goalSpoken(goal.label.en, goal.required, goal.done)
      }
    >
      <view className={`mission-goals-check mission-goals-check-${state}`}>
        {goal.done ? (
          <svg className="mission-goals-check-icon" content={tick} current-color={color.white} />
        ) : null}
      </view>
      <text className={`mission-goals-label mission-goals-label-${state}`}>{goal.label.en}</text>
      {goal.done ? <text className="mission-goals-done">{copy.report.done}</text> : null}
      {isNext ? <text className="mission-goals-next">{copy.scene.next}</text> : null}
    </view>
  );
}

function Section({
  heading,
  goals,
  nextId,
  complete,
}: {
  readonly heading: string;
  readonly goals: readonly MissionGoalState[];
  readonly nextId: string | null;
  readonly complete: boolean;
}): ReactNode {
  if (goals.length === 0) return null;
  const done = goals.filter((goal) => goal.done).length;
  return (
    <view className="mission-goals-section">
      <view className="mission-goals-head" accessibility-traits="header">
        <text className="mission-goals-head-text">{heading}</text>
        <text
          className={`mission-goals-head-text${complete ? " mission-goals-head-complete" : ""}`}
        >
          {`${String(done)}/${String(goals.length)}`}
        </text>
      </view>
      {goals.map((goal) => (
        <GoalRow key={goal.id} goal={goal} isNext={goal.id === nextId} />
      ))}
    </view>
  );
}

/**
 * 목표 체크리스트 시트입니다(안 A ⑭ · ⑮ — HUD 목표 알약을 누르면). 제목 Goals + 미션 이름, 남은 턴 · 힌트 칩, 필수 · 선택 구획.
 * 이룬 목표는 초록 체크 · 흐린 글 · 「Done」, 다음 목표 하나는 옅은 주황 면 · 「Next」, 남은 것은 빈 원. 필수를 다 이루면 맨 위
 * 초록 띠와 아래 「Finish and see report」(성공 카드 · HUD Finish와 같은 끝내기), 그 전에는 아래 안내 한 줄.
 */
export function MissionGoalsSheet(props: MissionGoalsSheetProps): ReactNode {
  const copy = useMissionCopy();
  const next = nextGoalOf(props.goals);
  const required = props.goals.filter((goal) => goal.required);
  const optional = props.goals.filter((goal) => !goal.required);
  return (
    <view data-testid={ids.goalsSheet}>
      <AppBottomSheet
        title={copy.goalsTitle}
        description={props.title}
        closeAccessibilityLabel={copy.scene.close}
        ondismiss={props.onClose}
      >
        <view className="mission-goals-body">
          <view className="mission-goals-chips">
            <view className="mission-goals-chip">
              <svg
                className="mission-goals-chip-icon"
                content={time}
                current-color={color.fg["neutral-muted"]}
              />
              <text className="mission-goals-chip-text">{copy.turnsLeft(props.turnsLeft)}</text>
            </view>
            <view className="mission-goals-chip">
              <svg
                className="mission-goals-chip-icon"
                content={light}
                current-color={color.fg["neutral-muted"]}
              />
              <text className="mission-goals-chip-text">
                {copy.scene.hintsLeft(props.hintsLeft)}
              </text>
            </view>
          </view>
          {props.requiredDone ? (
            <view
              className="mission-goals-complete"
              data-testid={ids.goalsComplete}
              accessibility-element={true}
              accessibility-label={`${copy.scene.requiredComplete}. ${copy.scene.requiredCompleteBody}`}
            >
              <view className="mission-goals-complete-mark">
                <svg
                  className="mission-goals-check-icon"
                  content={tick}
                  current-color={color.white}
                />
              </view>
              <view className="mission-goals-complete-text">
                <text className="mission-goals-complete-title">{copy.scene.requiredComplete}</text>
                <text className="mission-goals-complete-body">
                  {copy.scene.requiredCompleteBody}
                </text>
              </view>
            </view>
          ) : null}
          <Section
            heading={copy.scene.requiredSection}
            goals={required}
            nextId={next?.id ?? null}
            complete={props.requiredDone}
          />
          <Section
            heading={copy.scene.optionalSection}
            goals={optional}
            nextId={next?.id ?? null}
            complete={false}
          />
          {props.requiredDone && props.onFinish !== null ? (
            <view data-testid={ids.goalsFinish}>
              <Button
                label={copy.scene.finishReport}
                variant="neutral"
                size="l"
                width="fill"
                disabled={!props.finishEnabled}
                bindtap={props.onFinish}
              />
            </view>
          ) : (
            <text className="mission-goals-note">{copy.scene.goalsNote}</text>
          )}
        </view>
      </AppBottomSheet>
    </view>
  );
}
