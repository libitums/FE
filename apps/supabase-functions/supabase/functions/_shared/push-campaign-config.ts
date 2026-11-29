// 자동 캠페인 설정(ADR-0208, 개정 2026-11-29). 빈도 실험(안 보냄 · 하루 1번 · 하루 2번, 11-27 ~ 29)에서 하루 2번이
// 첫 알림 뒤 학습 복귀 7.4%로 대조군 4.9%보다 높아(+2.5%p) 사용자 결정으로 전원 하루 2번이 됐습니다 — 칸 · 대조군 없음.
// - 전원 현지 12시 + 20시.
// - 쉰 지 7일까지 매일, 7일째 저녁은 「매일 알림을 멈춘다」. 그 뒤는 10 · 14 · 21 · 30 · 45 · 60일째 저녁에 복귀 알림.
// - 문구는 진도 단계 셋(튜토리얼 · 다음 에피소드 · 에피소드 중간)마다 따로, 날마다 돌려 써 같은 말이 연달아 가지 않습니다.
// - 개정 ⟨2026-11-29 문구⟩: 튜토리얼은 하위 단계 넷(표지 · 레슨 1 · 레슨 2 · 나머지)마다 점심 7 · 저녁 6 — 쉰 지 7일 안에 같은 말이 다시 가지 않습니다.
//   묶음 이름은 그대로 「빈도 · tutorial」(`stages`), 문구 열쇠만 세그먼트별(`copy`)입니다.
// - 개정 ⟨2026-11-29 문구 검토 · 에피소드 중간 풀⟩: 에피소드 중간은 점심 9 · 저녁 8(기존 넷은 0 · 1번 자리 그대로).

import { midCopy } from "./push-campaign-copy-mid.ts";
import { nextCopy } from "./push-campaign-copy-next.ts";
import { lastCopy, winbackAnyCopy } from "./push-campaign-copy-shared.ts";
import { tutorialCopyBySegment } from "./push-campaign-copy-tutorial.ts";
import type { CampaignConfig, Copy, StageCopy } from "./push-campaign-types.ts";

const withShared = (copy: StageCopy): StageCopy => ({
  ...copy,
  winback: [...copy.winback, winbackAnyCopy],
});

export const pushCampaignConfig: CampaignConfig = {
  localHours: { noon: 12, evening: 20 },
  minIdleHours: 12,
  minGapHours: 6,
  dailyDays: 7,
  winbackDays: [10, 14, 21, 30, 45, 60],
  stages: {
    "tutorial-cover": "tutorial",
    "tutorial-lesson1": "tutorial",
    "tutorial-lesson2": "tutorial",
    "tutorial-rest": "tutorial",
    "episode-next": "next",
    "episode-mid": "mid",
  },
  copy: {
    ...tutorialCopyBySegment,
    next: withShared(nextCopy),
    mid: withShared(midCopy),
  },
  lastCopy,
};

/** 설정의 모든 문구 — 「문구 열쇠:자리:번호」 이름과 함께(언어 검증 테스트용). 열쇠는 세그먼트(튜토리얼) 또는 단계. */
export function allCampaignCopy(config: CampaignConfig): [string, Copy][] {
  const out: [string, Copy][] = [["last", config.lastCopy]];
  for (const [key, copy] of Object.entries(config.copy)) {
    if (copy === undefined) continue;
    for (const kind of ["noon", "evening", "winback"] as const)
      copy[kind].forEach((entry, index) => out.push([`${key}:${kind}:${index}`, entry]));
  }
  return out;
}
