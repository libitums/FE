import type { ReactNode } from "@lynx-js/react";

import { useUiCopy } from "../../lib/ui-copy";
import { WELCOME_PASS_MS } from "../../lib/welcome-pass";
import type { WelcomePassNoticeProps } from "./signup-reward.contract";
import { RewardModal } from "./SignupRewardModal";

/** 금액 줄의 시간 — 첫날 무제한 길이(1시간). */
const WELCOME_PASS_HOURS = WELCOME_PASS_MS / 3_600_000;

// 첫날 무제한 시작 안내(ADR-0186 개정 5) — 튜토리얼을 끝내고 지도로 돌아오면 한 번. 가입 보상 창 안의 무제한 줄을 대신합니다.
// 푸시 보상의 무제한 티켓 판(같은 틀 · 무대 · 「1h」 · 날지 않고 닫힘)에 있던 문구만 꽂습니다 — 위 알약 「WELCOME GIFT」, 제목
// 「Your gift is here!」, 보조문은 끝 시각 문장(「Every lesson is free until today, 9:41 PM.」, 모르면 「Start any lesson without a
// ticket.」). 새 문구 · 그림 없음. 엽전 칩 대상이 없어(날지 않음) 빈 id를 넘깁니다.
export function WelcomePassNotice({ end, onDone }: WelcomePassNoticeProps): ReactNode {
  const { signupReward: copy, tickets } = useUiCopy();
  return (
    <RewardModal
      tag={copy.tag}
      title={copy.pushTitle}
      body={end === null ? tickets.unlimitedModal.activeMessage : copy.unlimitedUntil(end)}
      reward={{ kind: "tickets", hours: WELCOME_PASS_HOURS }}
      coinTargetId=""
      onDone={onDone}
    />
  );
}
