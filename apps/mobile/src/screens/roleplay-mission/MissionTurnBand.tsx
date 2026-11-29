import type { ReactNode } from "@lynx-js/react";

import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import type { MissionTurnBand as Band } from "./mission-turn-band";
import { missionTestIds as ids } from "./mission-test-ids";

import "./roleplay-mission-turn.css";

export type MissionTurnBandProps = {
  readonly band: Band;
  /** 상대 이름(이름표와 같은 글). */
  readonly name: string;
  /** 줄인 동작 — 물결 막대가 서지 않고 점 하나만 섭니다. */
  readonly reducedMotion: boolean;
};

/** 보이는 글 끝의 말줄임표를 뗀 낭독 글(「… is talking」). */
const spokenOf = (text: string): string =>
  text.endsWith("…") ? text.slice(0, text.length - 1) : text;

function Marker({ band, reducedMotion }: Omit<MissionTurnBandProps, "name">) {
  if (band.speaker === "thinking")
    return (
      <view className="mission-turn-dots">
        <view className="mission-turn-dot-small" />
        <view className="mission-turn-dot-small mission-turn-dot-mid" />
        <view className="mission-turn-dot-small mission-turn-dot-faint" />
      </view>
    );
  if (band.speaker === "talking" && !reducedMotion)
    return (
      <view className="mission-turn-wave" data-testid={ids.turnBandWave}>
        <view className="mission-turn-wave-bar mission-turn-wave-bar-1" />
        <view className="mission-turn-wave-bar mission-turn-wave-bar-2" />
        <view className="mission-turn-wave-bar mission-turn-wave-bar-3" />
        <view className="mission-turn-wave-bar mission-turn-wave-bar-4" />
      </view>
    );
  return <view className="mission-turn-dot" />;
}

/**
 * 차례 띠입니다(시안 C, 사용자 결정 2026-11-30) — 단추 줄 바로 위 짙은 띠 하나. 왼쪽은 누구 차례인지(내 차례 주황 점 · 상대가 말하는
 * 중 물결 · 생각하는 중 점 셋 + 글), 오른쪽은 「n left」와 칸 막대(턴 상한 ≤ 10일 때만). 남은 턴이 1이면 테 · 칸 · 수가 경고 색이고
 * 글은 「Your last turn」. 낭독(내 차례로 바뀔 때 한 번)은 화면이 맡습니다.
 */
export function MissionTurnBand({ band, name, reducedMotion }: MissionTurnBandProps): ReactNode {
  const copy = useMissionCopy();
  const text =
    band.speaker === "talking"
      ? copy.turn.talking(name)
      : band.speaker === "thinking"
        ? copy.turn.thinking(name)
        : band.last
          ? copy.turn.yourLastTurn
          : copy.turn.yourTurn;
  const cells = band.cells;
  return (
    <view
      className={`mission-turn-band${band.last ? " mission-turn-band-last" : ""}`}
      data-testid={ids.turnBand}
      data-speaker={band.speaker}
      data-last={band.last ? "true" : "false"}
      data-motion={reducedMotion ? "reduced" : "standard"}
    >
      <view className="mission-turn-status">
        <Marker band={band} reducedMotion={reducedMotion} />
        <text
          className={`mission-turn-text${band.speaker === "thinking" ? " mission-turn-text-quiet" : ""}`}
          data-testid={ids.turnBandText}
          text-maxline="1"
          accessibility-element={true}
          accessibility-label={spokenOf(text)}
        >
          {text}
        </text>
      </view>
      <view
        className="mission-turn-count"
        data-testid={ids.turnBandCount}
        accessibility-element={true}
        accessibility-label={copy.turnsLeft(band.turnsLeft)}
      >
        <text className="mission-turn-count-text" accessibility-elements-hidden={true}>
          {copy.turn.left(band.turnsLeft)}
        </text>
        {cells === null ? null : (
          <view
            className="mission-turn-cells"
            data-testid={ids.turnBandCells}
            data-total={String(cells.total)}
            data-filled={String(cells.filled)}
            accessibility-elements-hidden={true}
          >
            {Array.from({ length: cells.total }, (_, index) => (
              <view
                key={index}
                className={`mission-turn-cell${index < cells.filled ? " mission-turn-cell-filled" : ""}`}
              />
            ))}
          </view>
        )}
      </view>
    </view>
  );
}
