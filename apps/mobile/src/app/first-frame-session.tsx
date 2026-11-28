// 메인 스레드의 세션입니다 — 첫 프레임(스플래시)만 그립니다(ADR-0149 「줄인 기록」 2).
//
// 메인 스레드가 컴포넌트를 렌더하는 길은 첫 렌더 · 첫 동기화 전 `updatePage` · template reload 셋이고 모두 처음 상태
// (`initialAppStart`)에서 시작합니다(ADR-0031 D8). 그 뒤 화면은 background의 `AppSession`이 그려 패치로 보냅니다.
// 그래서 메인 스레드는 `AppSession`(진행 · 티켓 · 상점 · 메신저 · 결선 전체)을 돌리지 않고, background의 첫 렌더와
// **같은 요소**만 만듭니다 — 같은 셸 틀(`AppShellFrame`) · 같은 클래스 · 같은 여백 · 같은 스플래시. 첫 렌더의
// 겹침 층(티켓 다 씀 · 받기 관문 · 지도 안내 · 답장 토스트)은 스플래시에서 모두 비어 있습니다.
// 두 스레드의 첫 요소가 같은지는 `first-frame-session.integration.test.tsx`가 봅니다.

import { useGlobalProps, useState } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import { safeAreaInsetsFrom } from "../lib/safe-area";
import { UiCopyContext, uiCopyFor } from "../lib/ui-copy";
import { loadUiLanguage } from "../lib/ui-language";
import { SplashScreen } from "../screens/splash/SplashScreen";
import { appShellClassName } from "./app-shell-class";
import { AppShellFrame } from "./app-shell-frame";
import "./main-thread-worklets";
import { shellInsetsFor } from "./full-bleed-screens";
import type { Nav } from "./nav-state";
import { currentScreen } from "./nav-reducer";
import { shellBottomLayout } from "./shell-bottom-layout";

// 메인 스레드에서는 이벤트가 불리지 않습니다 — 스플래시의 끝 알림은 background 세션의 결선이 받습니다.
const noTimeout = () => {};

export function FirstFrameSession({ start }: { readonly start: Nav }): ReactNode {
  const [language] = useState(loadUiLanguage);
  const screen = currentScreen(start);
  const splash = screen.name === "splash";
  const insets = shellInsetsFor(screen, safeAreaInsetsFrom(useGlobalProps()));
  // 스플래시에는 바가 서지 않습니다 — 아래 여백은 안전 영역만큼입니다(`shellBottomLayout`).
  const bottom = shellBottomLayout({
    showsNavigator: false,
    safeBottom: insets.bottom,
    tappableBottom: 0,
  });
  return (
    <UiCopyContext.Provider value={uiCopyFor(language)}>
      <AppShellFrame
        className={appShellClassName(splash, language)}
        insets={insets}
        paddingBottom={bottom.shellPaddingBottom}
        contentHidden={false}
        content={splash ? <SplashScreen onTimeout={noTimeout} /> : null}
        header={null}
        bottomBar={null}
        layers={null}
      />
    </UiCopyContext.Provider>
  );
}
