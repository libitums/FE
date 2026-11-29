import type { ReactNode } from "@lynx-js/react";
import { useMotion } from "@libitums/ui-lynx/motion";

import {
  ANSWER_NUDGE_TARGET_CLASS,
  AnswerNudgeGlow,
} from "../../components/answer-nudge/AnswerNudgeGlow";
import { playSound } from "../../lib/sound-effects";
import { useLearningInputGate } from "../learning/learning-input-gate";
import { useUiCopy } from "../../lib/ui-copy";
import { syllableTileAccessibilityLabel } from "./syllable-build";
import type { SyllableTilePlaceholderProps, SyllableTileProps } from "./syllable-build.contract";

import "./syllable-build-tile.css";

// 음절 타일 하나입니다. 창고에서는 테두리 있는 타일로, 칸에서는 면 없는 글자로 섭니다 — 같은 타일이 어느
// 목록에 있는가로 모양이 갈립니다. 창고에서 빠진 자리는 `SyllableTilePlaceholder`가 지킵니다.
// 누를 수 없는 타일(칸이 다 참 · 채점 뒤)은 모양을 바꾸지 않고 탭과 낭독 특성만 갈립니다.
export function SyllableTile({
  index,
  text,
  placedOrdinal,
  slotCount,
  interaction,
  romanization,
  nudged = false,
  onTap,
}: SyllableTileProps): ReactNode {
  const copy = useUiCopy();
  const motion = useMotion();
  const gate = useLearningInputGate();
  const handleTap = () => {
    "background only";
    if (!gate.open()) return;
    playSound("button");
    onTap(index);
  };
  const variant = placedOrdinal === null ? "bank" : "placed";
  const reading = romanization === undefined ? "" : " syllable-tile-with-reading";
  const glow = nudged && placedOrdinal === null;
  const base = `syllable-tile syllable-tile-${variant}${reading}${glow ? ` ${ANSWER_NUDGE_TARGET_CLASS}` : ""}`;
  // standard에서는 data-motion 속성을 아예 넘기지 않습니다.
  const motionProps = motion === "reduced" ? { "data-motion": "reduced" } : {};

  return (
    <view
      className={motion === "reduced" ? `${base} syllable-tile-motion-reduced` : base}
      data-testid={`syllable-build-tile-${index}`}
      {...motionProps}
      data-placed={placedOrdinal ?? "none"}
      data-interaction={interaction}
      flatten={false}
      accessibility-element={true}
      accessibility-label={syllableTileAccessibilityLabel(
        text,
        placedOrdinal,
        slotCount ?? 0,
        copy.syllableBuild,
      )}
      accessibility-traits={interaction === "locked" ? "disabled" : "button"}
      bindtap={interaction === "locked" ? undefined : handleTap}
    >
      {glow ? <AnswerNudgeGlow /> : null}
      {/* 보이는 이름을 지는 요소는 가리지 않습니다 — 글자에는 접근성 속성이 없습니다. */}
      {romanization === undefined ? null : (
        <text className="tile-romanization" data-testid={`syllable-build-tile-${index}-roman`}>
          {romanization}
        </text>
      )}
      <text className="syllable-tile-label">{text}</text>
    </view>
  );
}

// 창고에서 타일이 빠져나간 자리입니다. 같은 크기의 칸이 글자를 남긴 채 비활성 색으로 서서 「이 글자는 이미 썼다」를 보이고
// 창고의 배치가 흔들리지 않습니다. 이름은 `글자, used`이고 비활성으로 읽힙니다.
export function SyllableTilePlaceholder({
  index,
  text,
  romanization,
}: SyllableTilePlaceholderProps): ReactNode {
  const copy = useUiCopy();
  return (
    <view
      className={
        romanization === undefined
          ? "syllable-tile syllable-tile-placeholder"
          : "syllable-tile syllable-tile-placeholder syllable-tile-with-reading"
      }
      data-testid={`syllable-build-bank-slot-${index}`}
      flatten={false}
      accessibility-element={true}
      accessibility-label={copy.syllableBuild.usedTile(text)}
      accessibility-traits="disabled"
    >
      {romanization === undefined ? null : (
        <text className="tile-romanization syllable-tile-romanization-used">{romanization}</text>
      )}
      <text className="syllable-tile-label">{text}</text>
    </view>
  );
}
