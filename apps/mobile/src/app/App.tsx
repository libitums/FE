import { useGlobalProps, useState } from "@lynx-js/react";
import { MotionProvider, motionFromReducedMotion } from "@libitums/ui-lynx/motion";

import { reducedMotionFrom } from "../lib/reduced-motion";
import { SplashUpdateContext } from "../screens/splash/splash-update-context";
import { AppSession } from "./AppSession";
import { FirstFrameSession } from "./first-frame-session";
import type { AppProps } from "./app-props";
import { initialAppStart, nextAppStart } from "./app-start";
import type { AppStart } from "./leave-app.contract";
import { useEpisodeContentRefresh } from "./use-episode-content-refresh";
import { useMessengerRefresh } from "./use-messenger-refresh";
import { perfProbe } from "../lib/perf-probe";

// 바깥 App입니다 — `AppStart`(key · 첫 `Nav`) 하나만 쥡니다. `onLeaveApp`이 오면 key가 올라 `AppSession`이
// 처음부터 다시 섭니다(모든 App 상태가 처음 값).
export function App(props: AppProps = {}) {
  perfProbe().countRender("App");
  const [start, setStart] = useState<AppStart>(initialAppStart);
  // 동작 줄이기는 세션과 무관한 호스트 상태라 세션(key) 밖에서 Provider로 내립니다.
  const motion = motionFromReducedMotion(reducedMotionFrom(useGlobalProps()));
  // 에피소드 카탈로그를 읽고 서버의 새 에피소드를 앱 실행마다 한 번 받아 기기에 둡니다 — 세션(key) 밖이라
  // 로그아웃 · 재진입에 다시 돌지 않고, 결과는 세션에 prop으로 내립니다.
  const {
    content: episodeContent,
    splash,
    stagedReady,
    applyStaged,
    downloads,
  } = useEpisodeContentRefresh(props.episodeIntroEventSink ?? null);
  useMessengerRefresh();
  return (
    <MotionProvider motion={motion}>
      <SplashUpdateContext.Provider value={splash}>
        {/* 메인 스레드는 첫 프레임(스플래시)만 그립니다 — 세션 전체는 background에서만 돕니다(ADR-0149 「줄인 기록」 2). */}
        {__BACKGROUND__ ? (
          <AppSession
            key={start.key}
            {...props}
            episodeContent={episodeContent}
            stagedContentReady={stagedReady}
            applyStagedContent={applyStaged}
            downloadControls={downloads}
            start={start.nav}
            exit={start.exit}
            onLeaveApp={(exit) => setStart((current) => nextAppStart(current, exit))}
          />
        ) : (
          <FirstFrameSession key={start.key} start={start.nav} />
        )}
      </SplashUpdateContext.Provider>
    </MotionProvider>
  );
}
