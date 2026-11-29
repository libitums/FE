import type { ReactNode } from "@lynx-js/react";

import { Dialog } from "@libitums/ui-lynx/dialog";

import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { missionTestIds as ids } from "./mission-test-ids";

/**
 * 그만두기 확인(#705 그대로, 안 A ⑬) — 필수 전이면 「Quit this mission?」(머무르기가 주 단추 — 값을 돌려주지 않으므로, QA 12),
 * 필수 뒤면 「Finish this mission?」(끝내기 = 채점이 주 단추).
 */
export function MissionQuitDialog({
  requiredDone,
  onClose,
  onQuit,
}: {
  readonly requiredDone: boolean;
  readonly onClose: () => void;
  readonly onQuit: () => void;
}): ReactNode {
  const mission = useMissionCopy();
  const dialog = requiredDone
    ? { ...mission.extra.quitSuccess }
    : { title: mission.quitTitle, body: mission.quitBody, confirm: mission.quitConfirm };
  return (
    <view data-testid={ids.quitDialog}>
      <Dialog
        title={dialog.title}
        description={dialog.body}
        actions={
          requiredDone
            ? [
                { id: "quit", label: dialog.confirm },
                { id: "cancel", label: mission.quitCancel },
              ]
            : [
                { id: "cancel", label: mission.quitCancel },
                { id: "quit", label: dialog.confirm },
              ]
        }
        phase="visible"
        bindaction={(action) => {
          onClose();
          if (action === "quit") onQuit();
        }}
      />
    </view>
  );
}
