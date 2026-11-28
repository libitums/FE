import type { ReactNode } from "@lynx-js/react";

import document from "@libitums/icons/lynx/document";
import target from "@libitums/icons/lynx/target";
import { color } from "@libitums/design-tokens";

import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";

import "./roleplay-mission-badge.css";

/**
 * 롤플레이 목록의 미션 카드 꾸밈(안 L1, 2026-11-29 사용자 결정) — 주황 테 2 · 아래 주황 띠 5 · 왼쪽 위 「MISSION」 배지(과녁).
 * 대본형과 같은 160×190 틀 위에 겹쳐 그립니다. 잠긴 카드는 테 · 띠가 흐립니다. 낭독은 카드가 묶어 읽으므로 숨깁니다.
 */
export function MissionCardDecor({
  unitId,
  locked,
}: {
  readonly unitId: string;
  readonly locked: boolean;
}): ReactNode {
  const copy = useMissionCopy();
  return (
    <view
      className={`mission-card-decor${locked ? " mission-card-decor-locked" : ""}`}
      data-testid={`roleplay-list-item-decor-${unitId}`}
      accessibility-elements-hidden={true}
    >
      <view className="mission-card-band" />
      <view className="mission-card-frame" />
      <view className="mission-card-badge">
        <svg className="mission-card-badge-icon" content={target} current-color={color.white} />
        <text className="mission-card-badge-text">{copy.badge}</text>
      </view>
    </view>
  );
}

/** 카드 둘째 줄 앞 작은 아이콘 — 미션은 과녁, 대본형(스위치가 켜졌을 때)은 문서. */
export function RoleplayFormIcon({ kind }: { readonly kind: "mission" | "script" }): ReactNode {
  return (
    <svg
      className="mission-card-form-icon"
      content={kind === "mission" ? target : document}
      current-color={color.white}
    />
  );
}
