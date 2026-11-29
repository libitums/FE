// 첫날 무제한 시작 안내 결선(ADR-0186 개정 5) — 튜토리얼을 끝내 1시간이 시작됐으면, 지도가 한가하고 첫 유닛 안내가 없을 때 한 번
// 세웁니다(지도 안내 줄의 맨 앞 — 가입 보상 창이 있던 자리). 끝 시각 문장은 창이 처음 서는 렌더에서 한 번 정해 닫힐 때까지 둡니다.
// 「Got it」이면 이 계정 · 이 기기에 봤다고 적습니다. 이용권이 끝났거나 구독 중 · 구독 상태 모름이면 서지 않습니다(`welcomeNoticeDue`).

import type { ReactNode } from "@lynx-js/react";
import { useRef } from "@lynx-js/react";

import { welcomeGiftEndOf, type WelcomeGiftEnd } from "../lib/welcome-gift-time";
import { WelcomePassNotice } from "../screens/signup-reward/WelcomePassNotice";
import type { WelcomePass } from "./use-welcome-pass";

export type WelcomeNoticeInput = {
  readonly welcome: WelcomePass;
  /** 지도 루트이고 다른 겹침 · 안내가 없음. */
  readonly idle: boolean;
  /** 첫 유닛 안내가 지도를 덮는 동안 — 미룹니다. */
  readonly guideOn: boolean;
};

export function useWelcomeNotice(input: WelcomeNoticeInput): {
  readonly open: boolean;
  readonly layer: ReactNode;
} {
  const { welcome } = input;
  const latched = useRef(false);
  const end = useRef<WelcomeGiftEnd | null | undefined>(undefined);
  const open = welcome.noticeDue && ((input.idle && !input.guideOn) || latched.current);
  latched.current = open;
  if (!open) end.current = undefined;
  else if (end.current === undefined) end.current = welcomeGiftEndOf(welcome.pass, Date.now());

  const done = () => {
    latched.current = false;
    welcome.markNoticed();
  };
  return {
    open,
    layer: open ? <WelcomePassNotice end={end.current ?? null} onDone={done} /> : null,
  };
}
