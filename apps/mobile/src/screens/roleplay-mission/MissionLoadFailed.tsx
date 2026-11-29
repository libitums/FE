// 미션 칸을 읽지 못했을 때의 화면(2026-11-30, 서버 출처) — 까닭 한 줄과 다시 시도 · 목록으로. 채점 실패 화면(`MissionReportScreen`)과
// 같은 판(제목 · 흐린 본문 · 아래 단추 둘)을 씁니다. 전에는 목록으로 말없이 돌아갔습니다(#705 리뷰의 「갇힘 풀기」).

import type { ReactNode } from "@lynx-js/react";

import { Button } from "@libitums/ui-lynx/button";

import type { SafeAreaInsets } from "../../lib/safe-area";
import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { useScreenBack } from "../../lib/use-back-handler";
import { missionTestIds as ids } from "./mission-test-ids";

import "./roleplay-mission-report.css";

export type MissionLoadFailedProps = {
  readonly insets: SafeAreaInsets;
  readonly onRetry: () => void;
  readonly onExit: () => void;
};

export function MissionLoadFailed({ insets, onRetry, onExit }: MissionLoadFailedProps): ReactNode {
  const copy = useMissionCopy();
  useScreenBack(onExit);
  return (
    <view
      className="mission-report-screen"
      data-testid={ids.loadFailed}
      style={{ paddingTop: `${String(insets.top)}px`, paddingBottom: `${String(insets.bottom)}px` }}
    >
      <view className="mission-report-scroll">
        <view className="mission-report-body">
          <view className="mission-report-hero">
            <text className="mission-report-outcome" accessibility-traits="header">
              {copy.loadFailed.title}
            </text>
            <text className="mission-report-muted">{copy.loadFailed.body}</text>
          </view>
        </view>
      </view>
      <view className="mission-report-actions">
        <view data-testid={ids.loadRetry}>
          <Button
            label={copy.report.retryGrading}
            variant="brand"
            size="xl"
            width="fill"
            bindtap={onRetry}
          />
        </view>
        <view data-testid={ids.loadExit}>
          <Button
            label={copy.report.backToList}
            variant="text"
            size="xl"
            width="fill"
            bindtap={onExit}
          />
        </view>
      </view>
    </view>
  );
}
