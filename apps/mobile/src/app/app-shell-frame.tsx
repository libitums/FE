// 앱 셸의 요소 틀입니다 — 세션(`AppSession`, background)과 첫 프레임(`FirstFrameSession`, 메인 스레드)이 **같은 JSX**를
// 씁니다. 메인 스레드가 그린 첫 프레임에 background의 첫 렌더가 붙으려면(hydrate) 두 스레드의 그리기 틀(snapshot)이 같아야
// 하기 때문입니다(ADR-0149 「줄인 기록」 2). 값은 부르는 쪽이 정하고, 이 틀은 자리만 둡니다.

import type { ReactNode } from "@lynx-js/react";

import type { SafeAreaInsets } from "../lib/safe-area";

export type AppShellFrameProps = {
  readonly className: string;
  /** 셸이 잡는 여백입니다. 아래는 바가 서면 바 묶음 몫(`shellBottomLayout`)이라 따로 받습니다. */
  readonly insets: SafeAreaInsets;
  readonly paddingBottom: number;
  /** 상점 · 더보기 메뉴가 열려 있으면 뒤 콘텐츠를 낭독에서 뺍니다. */
  readonly contentHidden: boolean;
  /** 지금 화면입니다(`renderAppContent`). */
  readonly content: ReactNode;
  /** 탭 루트에서 콘텐츠 위에 겹치는 전역 머리입니다. */
  readonly header: ReactNode;
  /** 로그인 뒤 탭 루트에 겹치는 바입니다. */
  readonly bottomBar: ReactNode;
  /** 셸 위에 뜨는 층들입니다(티켓 다 씀 · 받기 관문 · 지도 안내 · 답장 토스트). */
  readonly layers: ReactNode;
};

export function AppShellFrame({
  className,
  insets,
  paddingBottom,
  contentHidden,
  content,
  header,
  bottomBar,
  layers,
}: AppShellFrameProps): ReactNode {
  return (
    <view
      className={className}
      data-testid="app-shell"
      style={{
        paddingTop: `${insets.top}px`,
        paddingBottom: `${paddingBottom}px`,
        paddingLeft: `${insets.left}px`,
        paddingRight: `${insets.right}px`,
      }}
    >
      <view
        className="app-content"
        data-testid="app-content"
        accessibility-elements-hidden={contentHidden}
      >
        {content}
        {header}
      </view>
      {bottomBar}
      {layers}
    </view>
  );
}
