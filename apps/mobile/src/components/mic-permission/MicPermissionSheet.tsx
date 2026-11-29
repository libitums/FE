// 마이크 사전 안내(P1) · 거부(P2) 시트입니다(ADR-0206). 고를 때까지 머무는 시트라 닫기 단추 · 바깥 누름으로 닫지 않습니다 —
// 사전 안내는 Allow microphone(시스템 창) · Not now(이 레슨의 말하기 건너뜀), 거부는 Open Settings · Continue without speaking.
// 설정을 연 뒤에도 시트는 그대로 서 있고, 앱이 앞으로 돌아와 허용이 확인되면 결선(`useMicPermission`)이 닫습니다.

import { useGlobalProps } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import { appVersionFrom } from "../../lib/app-version";
import type { AppPlatform } from "../../lib/app-version";
import type { MicDenied } from "../../lib/mic-permission";
import { useUiCopy } from "../../lib/ui-copy";
import type { MicPermissionCopy } from "../../lib/ui-copy-mic-permission";
import { AppBottomSheet } from "../app-bottom-sheet/AppBottomSheet";
import type { MicPermission } from "./use-mic-permission";

/**
 * 거부 시트 문구 — 거부된 권한을 이름합니다(iOS는 마이크 · 음성 인식이 따로, QA I4-1). Android의 「Open Settings」는 앱 정보
 * 첫 화면까지만 열어 거기서 누를 길(Permissions → Microphone)을 적습니다(QA F5-5).
 */
function deniedCopyOf(
  copy: MicPermissionCopy,
  denied: MicDenied,
  platform: AppPlatform | null,
): { title: string; body: string } {
  if (denied === "speech") return { title: copy.speechDeniedTitle, body: copy.speechDeniedBody };
  if (denied === "both") return { title: copy.bothDeniedTitle, body: copy.bothDeniedBody };
  const body = platform === "android" ? copy.deniedBodyAndroid : copy.deniedBody;
  return { title: copy.deniedTitle, body };
}

export function MicPermissionSheet({ mic }: { readonly mic: MicPermission }): ReactNode {
  const copy = useUiCopy().micPermission;
  const platform = appVersionFrom(useGlobalProps())?.platform ?? null;
  if (mic.sheet === null) return null;
  const prime = mic.sheet === "prime";
  const denied = deniedCopyOf(copy, mic.denied, platform);
  const tap = (run: () => void) => (): void => {
    "background only";
    run();
  };
  return (
    <view data-testid="mic-permission-sheet" data-sheet={mic.sheet} data-denied={mic.denied}>
      <AppBottomSheet
        title={prime ? copy.primeTitle : denied.title}
        description={prime ? copy.primeBody : denied.body}
        closeAccessibilityLabel={copy.close}
        dismissible={false}
        ondismiss={() => {}}
        actions={
          prime
            ? [
                {
                  id: "allow",
                  label: copy.allow,
                  loading: mic.waiting,
                  bindtap: tap(mic.allow),
                },
                {
                  id: "not-now",
                  label: copy.notNow,
                  disabled: mic.waiting,
                  bindtap: tap(mic.notNow),
                },
              ]
            : [
                { id: "settings", label: copy.openSettings, bindtap: tap(mic.openSettings) },
                { id: "continue", label: copy.continueWithout, bindtap: tap(mic.continueWithout) },
              ]
        }
      />
    </view>
  );
}
