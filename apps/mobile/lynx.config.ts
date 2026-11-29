import { readFileSync } from "node:fs";
import path from "node:path";

import { defineConfig, type Config } from "@lynx-js/rspeedy";
import { pluginQRCode } from "@lynx-js/qrcode-rsbuild-plugin";
import { pluginReactLynx } from "@lynx-js/react-rsbuild-plugin";

import { pluginPageConfig } from "./lynx-page-config.ts";

const uiLynxRoot = path.resolve(import.meta.dirname, "../../packages/ui-lynx");

// ui-lynx의 공개 export(`./dist/...`)를 같은 자리의 src로 1:1 대응시킨 정확 일치 alias.
// 디렉터리 통째 alias는 `text-field/styles.css` 같은 CSS subpath가 src의 실제 파일명과
// 달라 깨진다 — exports 표를 그대로 읽어 subpath 이름을 지킨다.
function uiLynxSourceAliases(): Record<string, string> {
  const manifest = JSON.parse(readFileSync(path.join(uiLynxRoot, "package.json"), "utf8")) as {
    exports: Record<string, string | { import?: unknown; default?: unknown } | null>;
  };
  const aliases: Record<string, string> = {};
  for (const [subpath, target] of Object.entries(manifest.exports)) {
    // exports는 중첩 조건 객체나 null도 허용한다 — 문자열로 풀리는 것만 다룬다.
    const file = typeof target === "string" ? target : (target?.import ?? target?.default);
    if (typeof file !== "string" || !file.startsWith("./dist/")) continue;
    const source = file.replace("./dist/", "./src/").replace(/\.js$/, ".ts");
    aliases[`@libitums/ui-lynx${subpath.slice(1)}$`] = path.join(uiLynxRoot, source);
  }
  return aliases;
}

// `@rsbuild/plugin-type-check`을 넣지 않는 것이 결정의 일부다 (ADR-0006 D1).
// build가 타입 검사를 겸하면 실패 원인이 타입인지 번들링인지 읽히지 않는다.
// 타입 검사는 `pnpm typecheck`(tsc --noEmit)이 단독으로 맡는다.
// 롤플레이 미션 스위치(`src/screens/roleplay-mission/roleplay-mission-ready.ts`)를 빌드 시점에 읽습니다 — 정본은 그 파일 하나.
// 미션 코드는 dev 빌드이거나 스위치가 켜졌을 때만 번들에 싣습니다(`__ROLEPLAY_MISSION_IN_BUNDLE__`, ADR-0193 · 번들 천장 ADR-0149).
// 모듈 사이의 상수는 번들러가 접지 못해(실측: 상수 export로는 미션 코드가 그대로 남음) `defineDCE`로 글자를 바꿔 넣습니다.
function roleplayMissionReady(): boolean {
  const source = readFileSync(
    path.join(import.meta.dirname, "src/screens/roleplay-mission/roleplay-mission-ready.ts"),
    "utf8",
  );
  const match = /export const ROLEPLAY_MISSION_READY = (true|false);/.exec(source);
  if (match === null) throw new Error("ROLEPLAY_MISSION_READY를 읽지 못했습니다");
  return match[1] === "true";
}

// 내부 테스터 빌드의 미션 스위치 — 빌드 변수 `ROLEPLAY_MISSION_BUILD`(`server` 서버 출처 · `fake` 가짜 출처, dev 빌드만).
// 비우면 `off` — 출시 빌드의 기본값입니다(미션 코드 0). 운영 서버는 시험 계정(`duru_tester`)에게만 미션 목록을 줍니다.
// 사용법은 `docs/operations/roleplay-mission-tester-build.md`.
export function roleplayMissionBuild(raw: string | undefined): "off" | "server" | "fake" {
  if (raw === undefined || raw === "" || raw === "off") return "off";
  if (raw === "server" || raw === "fake") return raw;
  throw new Error(`ROLEPLAY_MISSION_BUILD는 server · fake · off 중 하나입니다: ${raw}`);
}

export default defineConfig(({ command }): Config => {
  const dev = command === "dev";
  const missionBuild = roleplayMissionBuild(process.env.ROLEPLAY_MISSION_BUILD);
  const missionInBundle = dev || roleplayMissionReady() || missionBuild !== "off";
  const missionDefineDCE = {
    define: {
      __ROLEPLAY_MISSION_IN_BUNDLE__: JSON.stringify(missionInBundle),
      __ROLEPLAY_MISSION_BUILD__: JSON.stringify(missionBuild),
    },
  };
  return {
    source: {
      // 진입점은 src/app/ 이 소유한다 (ADR-0003 D5).
      // playground는 dev에서만 붙는 ui-lynx 디자인 확인용 번들이다 — build 산출물에 없다.
      entry: dev
        ? { main: "./src/app/index.tsx", playground: "./src/playground/index.tsx" }
        : "./src/app/index.tsx",
    },
    resolve: {
      // dev에서만 ui-lynx를 dist가 아니라 src로 읽어 컴포넌트 수정이 HMR로 바로 반영되게 한다.
      // build는 공개 export(dist)를 그대로 소비한다 (ADR-0025 D1).
      alias: {
        ...(dev ? uiLynxSourceAliases() : {}),
        // `@posthog/core`의 index barrel은 로그 · 메트릭 · 트레이스 · 설문 모듈까지 끌어와
        // 번들을 약 235 kB 키운다. `PostHogCore`만 든 `dist/posthog-core.mjs`로 별칭하면
        // 약 68 kB만 는다(ADR-0029). 패키지 exports에 이 subpath가 없어 파일 경로로 건다.
        // 버전을 올릴 때 이 경로가 그대로인지 다시 확인한다.
        "@posthog/core$": path.resolve(
          import.meta.dirname,
          "node_modules/@posthog/core/dist/posthog-core.mjs",
        ),
      },
    },
    plugins: [
      // dev 서버가 Explorer가 붙을 URL/QR을 낸다 (ADR-0006 D1)
      pluginQRCode(),
      // 호스트가 실행 중에 넘기는 값(Android 내비게이션 모드 전환 · 회전의 safe area)을
      // `useGlobalProps`가 받아 다시 그리게 합니다. 기본값('reactive')에서는 갱신이 와도
      // 다시 그려지지 않고 다음 상태 변경에야 새 값이 보였습니다(기기 확인, N9).
      // 앱의 globalProps 읽기는 전부 `useGlobalProps`입니다(`lynx.__globalProps` 직접 읽기 없음).
      //
      // `extractStr`는 켜지 않습니다(ADR-0169 D8 개정). 설치된 ReactLynx에서 이 옵션은 `__EXTRACT_STR__`만
      // 정의하고, 런타임 main-thread `processData`가 읽는 `__EXTRACT_STR_IDENT_FLAG__`는 어떤 플러그인도
      // 정의하지 않아 실행마다 ReferenceError가 났습니다. 문자열을 실제로 뽑는 단계도 오픈소스 빌드에는 없습니다.
      pluginReactLynx({ globalPropsMode: "event", defineDCE: missionDefineDCE }),
      // 여러 손가락 터치를 켭니다 — 꺼져 있으면 두 엄지로 빠르게 칠 때 겹친 둘째 키가 JS에 오지 않습니다(ADR-0112 개정 ⟨여러 손가락⟩).
      pluginPageConfig(),
    ],
    tools: {
      // `extractStr`가 번들을 약 103 kB 줄이던 몫은 이 한 가지였습니다: `.json`을 `JSON.parse('…')` 문자열이
      // 아니라 객체 리터럴로 내는 플러그인 규칙(`react:json-parse`, `JSONParse: false`)을 main-thread에만이
      // 아니라 background에도 겁니다. 플러그인이 `extractStr`일 때 하던 일과 같습니다
      // (`@lynx-js/react-rsbuild-plugin` `applyGenerator`). 플러그인을 올릴 때 규칙 이름이 그대로인지 확인합니다 —
      // `src/app/lynx-build-config.integration.test.ts`가 최종 설정에서 이 규칙을 검사합니다.
      bundlerChain(chain) {
        chain.module.rule("react:json-parse").delete("issuerLayer");
      },
      rspack: {
        module: {
          // 개발용 탐침 화면(손글씨 · 말하기)은 `__DEV__`가 참일 때만 `render-dev-probe.tsx`로 그립니다.
          // release에서는 호출이 죽은 코드가 되지만, 패키지에 `sideEffects` 표시가 없으면 번들러가 쓰이지
          // 않는 import라도 모듈을 남깁니다(탐침 CSS · 모듈 본문 약 27 kB). 이 파일 하나만 부수 효과
          // 없음으로 표시해 import를 통째로 버리게 합니다 — release 번들 약 −40 kB(ADR-0171).
          rules: [
            { test: /render-dev-probe\.tsx$/, sideEffects: false },
            // 롤플레이 미션의 가짜 출처 · 가짜 기기 · fixture도 같은 길로 release에서 뺍니다(`roleplay-mission-dev-fakes.ts`).
            { test: /roleplay-mission-dev-fakes\.ts$/, sideEffects: false },
            // 스위치가 꺼진 release에서 미션 화면 · 문구 · CSS 전체를 뺍니다(`roleplay-mission-entry.ts`, ADR-0193).
            { test: /roleplay-mission(-list)?-entry\.ts$/, sideEffects: false },
            // 메인 스레드는 첫 화면(스플래시)만 그려(`render-app-content.tsx`) 다른 화면만 쓰는 ui-lynx 컴포넌트의 import가
            // 쓰이지 않게 됩니다. ui-lynx의 `sideEffects`는 CSS만 적어, 그대로 두면 그 모듈이 통째로 빠지면서 모듈 최상위의
            // 그리기 틀(snapshot) 등록도 사라지고, background가 그 화면을 열 때 메인 스레드가 「Snapshot not found」로
            // 멈춥니다. 메인 스레드 쪽에서만 부수 효과 있음으로 둡니다 — background에 걸면 쓰지 않는 컴포넌트까지 실립니다.
            // 확인: `pnpm size:snapshots`(ADR-0149 「줄인 기록」 1).
            {
              test: /[\\/]ui-lynx[\\/]dist[\\/].*\.jsx?$/,
              issuerLayer: "react:main-thread",
              sideEffects: true,
            },
            // 디자인 토큰 JS는 묶음마다 최상위 `deepFreeze(...)`를 불러, 앱이 쓰는 color · motion · opacity
            // 말고도 typography · font · elevation 등 열두 묶음이 두 스레드에 다 실립니다. 최상위 호출만
            // 순수로 표시해 쓰이지 않는 묶음을 버립니다 — release 번들 약 −14 kB.
            {
              test: /@libitums[\\/]design-tokens[\\/]dist[\\/]index\.js$/,
              loader: path.resolve(
                import.meta.dirname,
                "devtools/bundle-size/pure-token-exports-loader.cjs",
              ),
            },
          ],
        },
      },
    },
  };
});
