# 작업 흐름

## 첫 설정

1. `corepack enable` — 꺼져 있으면 `packageManager` 고정이 무시되고 pnpm 버전이 갈린다.
2. `nvm use` — `.nvmrc`의 Node를 맞춘다. `engines`가 `>=22.12 <23`을 막아준다.
3. GitHub Packages 인증을 **저장소 밖**에 둔다. 없으면 `pnpm install`이 `@libitums/*`에서
   `401`로 죽는다.

   ```ini
   # ~/.npmrc  (저장소가 아니라 홈 디렉터리다)
   //npm.pkg.github.com/:_authToken=<GitHub PAT, scope: read:packages>
   ```

   **저장소 `.npmrc`에 넣으면 동작하지 않는다.** pnpm v10.34.2·v11.5.3부터 저장소가
   소유한 `.npmrc`의 인증 항목을 무시한다. 무시될 때
   ` WARN  Ignored project-level auth setting`이 뜬다. 저장소 `.npmrc`에는 registry
   연결 한 줄(`@libitums:registry=…`)만 커밋한다. `.env`에 넣어도 동작하지 않는다 —
   pnpm이 그 파일을 읽지 않는다.

   CI에서는 `actions/setup-node`가 **사용자 수준** `.npmrc`를 쓰므로 `NODE_AUTH_TOKEN`이
   그대로 동작한다.

([ADR-0005 D3](../adr/0005-runtime-and-package-manager-versions.md),
[ADR-0014 D3](../adr/0014-design-system-consumption-verified.md))

## 명령

| 명령                                                         | 하는 일                                                                                | 하지 않는 일                      |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------- | --------------------------------- |
| `pnpm dev`                                                   | rspeedy dev 서버. Explorer가 붙을 URL/QR                                               | 타입 검사·린트                    |
| `pnpm build`                                                 | UI package → mobile bundle → Storybook Lynx 정적 카탈로그                              | **타입 검사**                     |
| `pnpm preview`                                               | 빌드 산출물을 Explorer로 확인                                                          | 빌드                              |
| `pnpm typecheck`                                             | `tsc --noEmit`                                                                         | 코드 생성                         |
| `pnpm lint`                                                  | 정적 검사 + CSS 토큰 접두사 + UI package/Storybook 순환 + UI 리터럴 + 모션 리터럴 검사 | **자동 수정** (`lint:fix`가 따로) |
| `pnpm format`                                                | 포맷 적용 (`oxfmt`)                                                                    | 검사만 (`format:check`가 따로)    |
| `pnpm bundle:host`                                           | `build` + 호스트로 사본 복사                                                           | 네이티브 빌드                     |
| `pnpm bundle:android`                                        | UI package·mobile 빌드 + Android 자산 복사                                             | 네이티브 빌드                     |
| `pnpm test:android-bundle`                                   | Android 자산 복사 통합 테스트                                                          | Android SDK 빌드                  |
| `pnpm test`                                                  | UI package, mobile, Storybook의 자동 테스트와 보고서 정책                              | native 수동 확인                  |
| `pnpm storybook:lynx`                                        | Lynx Web bundle watch + Storybook dev server (`localhost:6006`)                        | native host 검증                  |
| `pnpm storybook:lynx:build`                                  | Lynx Web bundle + 정적 Storybook 생성                                                  | dev server 유지                   |
| `pnpm performance:reports:gate`                              | **지금 이 브랜치가 CI의 보고서 정책을 통과하나.** 범위를 스스로 구한다                 | 임의 범위 감사 (아래가 따로)      |
| `pnpm performance:reports:check --base <base> --head <head>` | **임의의 두 commit을 감사한다.** 소급 확인용                                           | 범위 자동 산출 (위가 따로)        |
| `pnpm --filter @libitums/mobile performance:capture:smoke`   | iOS Host 준비부터 수집·분석·cleanup까지 native 연결 확인                               | 실기 baseline·수치 threshold      |
| `pnpm adr:enforcement` | ADR마다 테스트 · 검사 도구 · CI의 인용을 세어 요약을 찍는다. `--write`는 `docs/adr/enforcement.md`를 다시 쓴다 | 검사 — 실패하지 않는다 |
| `pnpm size:check`                                            | 빌드 산출물 크기를 `devtools/bundle-size/budget.json`의 천장과 대조                    | 빌드 (먼저 `pnpm build`)          |
| `pnpm test:coverage`                                         | 커버리지 측정 (숫자만 남긴다). CI는 따로 돌지 않고 테스트 잡이 `VITEST_COVERAGE=1`로 센다 | 게이트 — 퍼센트로 막지 않는다     |
| `pnpm verify`                                                | format:check → typecheck → lint → test → build → size:check → performance:reports:gate | 네이티브 빌드                     |

- **한 명령은 한 가지 이유로만 실패한다.** 명령이 두 가지 일을 겸하게 만들지 않는다.
  이 규칙은 **잎 명령**에 걸린다 — `verify`는 잎이 아니라 순서기라서 단계가 여럿이다.
- **번들 크기는 PR마다 증감을 보고하고, 천장만 막는다**([ADR-0149](../adr/0149-bundle-size-ceiling-and-report.md)).
  CI가 main 대비 증감 표를 PR 댓글 하나에 고쳐 쓴다. `size:check`는 **천장**(`budget.json`의 `maxBytes`)을 넘을
  때만 실패한다. 천장은 실측에 맞춰 올리지 않는다 — 넘으면 먼저 줄이고, 바꾸려면 저사양 기기 첫 실행 시간 근거와
  사용자 결정이 필요하다([절차](../performance/startup-ceiling.md)).
- **커버리지는 게이트가 아니다.** 무엇을 덮을지는 계층별 테스트 계획이 정하고, 퍼센트는 CI
  작업 요약에 숫자로만 남는다.
- **`pnpm verify`가 게이트의 단일 출처다.** CI는 그 안의 잎 명령을 **잡 여럿으로 나눠 병렬로**
  돈다 — 하나로 이으면 첫 실패에서 멈춰 나머지를 다음 밀기까지 못 보기 때문이다. 두 쪽이
  어긋나지 않는지는 `devtools/ci-wiring/`의 테스트가 지킨다(검사를 CI에서 빼면 그 이름을 짚어
  실패한다).
- **`pnpm verify`가 CI 게이트 전부다.** 로컬에서 이 한 줄이 초록이면 CI의 검사 단계도
  초록이다. **CI에만 있고 로컬에 없는 검사를 만들지 않는다** — 검사를 늘릴 때는
  workflow에 단계를 더하지 말고 `verify`에 넣는다.
  **예외 하나: `Android build`** (2026-10-18). Android SDK · JDK를 모든 로컬에 요구하지 않으려고
  `verify` 밖에 둔 필수 검사다. `apps/android/` · 번들 동기화 · 호스트 오디오 · 루트 `package.json` ·
  잠금 파일 · CI 파일을 바꾼 PR은 `pnpm verify`만으로 CI 초록을 보장하지 못하므로 로컬에서
  `pnpm bundle:android && (cd apps/android && ANDROID_HOME=~/Library/Android/sdk ./gradlew :app:assembleBundled)`
  를 함께 돌린다. 어느 경로가 해당하는지는 `devtools/android-build/paths.mjs`가 정본이다.
- 앱만 돌리려면 `pnpm --filter @libitums/mobile <cmd>`. Storybook만 돌리려면
  `pnpm --filter @libitums/storybook-lynx <cmd>`. 루트 스크립트는 `pnpm -r`이 아니라
  명시적 `--filter`를 쓴다 — 범위를 넓히는 것은 명시적 결정이어야 한다.
- CI도 **같은 저장소 스크립트를 같은 이름으로** 쓴다. 다른 것은 **범위 산출뿐**이다 —
  CI는 PR base/head를 `POLICY_BASE`·`POLICY_HEAD`로 받고, 로컬은 `origin/main`과의
  merge-base부터 `HEAD`까지에 **아직 커밋 안 한 작업 트리 변경을 합쳐서** 본다.
  그래서 **로컬이 CI보다 더 많이 본다.**
- 네이티브 빌드는 `verify`에 들어가지 않는다. Xcode에서 돈다.

### UI Lynx Storybook 확인

`apps/storybook-lynx`는 자체 UI Catalog와 병행하지 않는다. Storybook manager는
브라우저에서 동작하지만 Canvas는 Rspeedy가 만든 실제 `.web.bundle`을 `<lynx-view>`에서
실행한다. 최종 리뷰 뒤에는 `pnpm storybook:lynx`를 실행한 채 localhost URL을 Codex 앱
브라우저 패널에 연다. 세부 수동 흐름과 native에서만 확인할 항목은
[`docs/e2e/ui-lynx-storybook.md`](../e2e/ui-lynx-storybook.md)를 따른다 (ADR-0025 D2·D5).

> **그래서 로컬이 CI보다 먼저 빨개진다.** `apps/mobile/src/` 아래를 고치고 아직
> 보고서를 안 썼으면 커밋 전에도 `pnpm verify`가 실패한다. **고장이 아니라 게이트가
> 일찍 말하는 것이다.** 반대 방향(로컬 초록인데 CI 빨강)이 이 구성이 없앤 상태다.
>
> `origin/main`이 낡았으면 범위가 실제보다 **넓어질** 수 있다. 넓은 쪽으로만 틀리므로
> 없는 보고서를 요구할 수는 있어도 있는 위반을 놓치지는 않는다. 요구가 이상하면
> `git fetch origin main` 뒤에 다시 돌린다.

([ADR-0006 D1·D2·D3](../adr/0006-command-interface-and-test-layers.md),
[ADR-0012 D6](../adr/0012-native-host-app-minimal.md),
[ADR-0021 D1·D2](../adr/0021-performance-report-ci-automation.md),
[ADR-0025 D2·D5·D6](../adr/0025-ui-lynx-package-and-storybook-catalog.md))

## PR

1. 브랜치를 판다. **`main`에 직접 push하지 않는다.**
2. PR 전 로컬에서 `pnpm verify`를 돌린다. **이 한 줄이 CI 잡의 검사 단계 전부다** —
   따로 돌릴 검사는 없다.
3. 사용자 대면 기능을 바꿨다면 영향 시나리오의 분석 기록을
   `docs/performance/reports/`에 같은 PR로 남긴다. 수집기가 없는 동안의 `미측정` 기록은
   허용하지만 baseline이나 성능 통과로 세지 않는다
   ([ADR-0018 D9](../adr/0018-lynx-performance-analysis-boundary.md)).
4. PR을 올리고 diff를 **사람이 읽는다.** 구현 상당 부분을 에이전트가 만들기 때문에
   이 지점이 구조적으로 필요하다.
5. **squash로 머지한다.** `main`의 커밋 하나 = PR 하나여야 `git revert <sha>` 하나로
   통째로 되돌릴 수 있다. 커밋 제목은 PR 제목을 쓴다.

> **이 절차는 `main` ruleset이 강제한다** (2026-10-17). PR 없이 `main`에 push할 수 없고, squash만 허용되며,
> Linux Verify의 다섯 잡(`Format, types, lint` · `Tests` · `Build and bundle size` · `Performance report policy` ·
> `Android build`)이 초록이어야 병합된다. 우회 행위자는 없다. `Android build`는 Android에 닿는 변경이 없는 PR에서
> 빌드를 건너뛰고 성공한다. 앞 네 잡의 잎 명령을 합치면 `pnpm verify`와 같다 —
> `devtools/ci-wiring`이 그 일치를 지킨다. **잡 이름을 바꾸면 ruleset의 필수 검사도 함께 바꾼다** — 이름이
> 어긋나면 그 검사는 영영 대기 상태로 남아 모든 PR이 막힌다. `Tests`는 mobile 샤드 셋과 `Tests · rest`를 기다려 하나라도
> 실패하면 실패한다. 커버리지는 그 실행들이 같이 세어 Step Summary에 숫자만 남긴다. iOS performance smoke는 수동 실행과 평일 정기 실행에서만 동작하는
> 비차단 관측이다.

([ADR-0009 D4·D5·D6](../adr/0009-vcs-hygiene-ci-and-merge-gate.md),
[ADR-0021](../adr/0021-performance-report-ci-automation.md))

## 문서를 같은 PR에서 고친다

- 규약을 바꾸는 변경 → `docs/conventions/`를 같은 PR에서 고친다
  ([ADR-0010 D4](../adr/0010-convention-docs-and-design-done-criteria.md)).
- 화면을 추가하거나 흐름을 바꾸는 변경 → `docs/e2e/`의 해당 흐름 파일을 같은 PR에서 고친다
  ([ADR-0006 D6](../adr/0006-command-interface-and-test-layers.md)).
- 사용자 대면 기능을 추가하거나 바꾸는 변경 → `docs/performance/reports/`의 영향 시나리오
  기록을 같은 PR에서 추가·갱신한다
  ([ADR-0018 D9](../adr/0018-lynx-performance-analysis-boundary.md)).
- 결정을 바꾸는 변경 → ADR을 고친다. 새 번호를 붙일지 제자리에서 고칠지는
  [ADR-0010 D10](../adr/0010-convention-docs-and-design-done-criteria.md)이 정한다.
- **ADR을 고치는 변경 → 그 ADR을 링크한 `docs/conventions/`·`docs/screens.md` 자리를
  같은 PR에서 전부 연다.** 링크만 갈아끼우는 것이 아니라 **본문이 아직 옛 결정을
  말하는지** 읽는다. 규약과 명세는 ADR의 재진술이라 원본이 바뀌면 함께 바뀐다
  ([ADR-0010 D4](../adr/0010-convention-docs-and-design-done-criteria.md)).
- **가정이 해소되는 변경 → 그 가정을 인용한 코드 주석을 같은 PR에서 걷는다.**
  `docs/adr/README.md`의 가정을 인용한 주석도 재진술이다
  ([ADR-0010 D4](../adr/0010-convention-docs-and-design-done-criteria.md)).
- 문서는 `[Frontend]` 이슈 외의 이슈를 링크·언급하지 않는다. 대신 사실을 적는다
  ([ADR-0010 D9](../adr/0010-convention-docs-and-design-done-criteria.md)).

## Node·pnpm·Lynx 버전을 올릴 때

아래를 통과한 뒤에만 커밋한다. 생략하지 않는다.

1. `pnpm install --frozen-lockfile`
2. `pnpm verify`
3. **자체 호스트 앱에서 앱이 실제로 뜨는 것까지 확인.** Explorer만으로는 통과가 아니다.

([ADR-0005 D4](../adr/0005-runtime-and-package-manager-versions.md))

## Explorer의 Lynx 런타임 버전

Explorer는 남의 빌드라 잠글 수 없다. **하한은 3.9다** — 그 미만이면 `var(--token)`이
조용히 무효가 되고, 에러도 테스트 실패도 없이 스타일만 안 먹는다.

첫 화면을 띄우기 전에 버전을 확인하고 아래에 적는다.

| 확인일     | Explorer 릴리스                | 받은 자산                       | 시뮬레이터               |
| ---------- | ------------------------------ | ------------------------------- | ------------------------ |
| 2026-08-25 | **4.0.1** (`lynx-family/lynx`) | `LynxExplorer-arm64.app.tar.gz` | iOS 26.5 / iPhone 17 Pro |

설치는 명령으로 재현된다. **번들 로드만 수동**이다 — `lynx://` 딥링크는 앱을 열기만 하고
번들을 자동으로 불러오지 않는다(두 형식 모두 확인).

```sh
gh release download 4.0.1 --repo lynx-family/lynx \
  --pattern 'LynxExplorer-arm64.app.tar.gz'
mkdir -p LynxExplorer-arm64.app
tar -zxf LynxExplorer-arm64.app.tar.gz -C LynxExplorer-arm64.app/
xcrun simctl boot 'iPhone 17 Pro' && open -a Simulator
xcrun simctl install booted LynxExplorer-arm64.app
xcrun simctl launch booted com.lynx.LynxExplorer
pnpm dev   # 나온 URL을 Explorer의 Bundle URL 칸에 붙여넣고 Go
```

## 자체 호스트 앱

`apps/ios`가 판정 환경이다 (ADR-0012 D5). 개발 루프는 Explorer이고, 여기서는 **빌드
산출물 로드** · **영속 저장소** · **오디오 재생**을 확인한다 — 셋 다 Explorer에서는
확인할 수 없다.

**Explorer에서 확인할 수 없는 이유가 둘로 갈린다.**

| 무엇                          | 왜 Explorer가 못 보나                                                                                                                                            | 그래서                                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 빌드 산출물 로드              | Explorer는 dev 서버 번들을 받는다                                                                                                                                | **Release** 호스트가 필요하다                                                                     |
| 영속 저장소 · **오디오 재생** | **Explorer에 네이티브 모듈이 없다** (ADR-0012 D3). 호스트가 등록한 모듈은 둘이다 — `StorageModule` · `AudioPlaybackModule` (`docs/adr/README.md` 호스트 모듈 표) | **호스트**가 필요하다. **Debug 호스트로도 된다** — 모듈과 오디오 자산은 두 구성에 똑같이 들어간다 |

> **오디오가 Explorer에서 안 나는 것은 고장이 아니다.** 모듈이 없을 때 조용히 재생하지
> 않는 것이 정상 동작이다 (ADR-0017 D3) — 던지지도, 페이지가 죽지도 않는다.
> **정상과 고장이 같아 보이는 자리**이므로, 소리는 호스트에 올려서만 판정한다
> (`docs/e2e/listening.md` A~I).
>
> **네이티브 파일이나 오디오 자산이 바뀌면 호스트를 재빌드해야 한다.** `pnpm bundle:host`
> 는 Lynx 번들만 갈아끼운다 — 네이티브 쪽은 따라오지 않는다. 자산은 `audio/` **폴더
> 참조**라 디렉터리에 넣고 빼는 것이 자동으로 따라오지만, **등록이 어긋나도 빌드는
> 성공하고 `pnpm verify`도 전부 green이다.** 그래서 자산이 늘거나 줄면 **빌드된 `.app`
> 안을 직접 센다.**
>
> ```sh
> find /tmp/dd/Build/Products/Debug-iphonesimulator/Host.app -name '*.m4a' | wc -l
> ```
>
> **「초록인데 아무것도 안 본 것」은 이 저장소에서 두 모양으로 나왔다.** 위 자산 등록이
> 하나고, 다른 하나는 **로컬 `pnpm verify`는 초록인데 CI가 빨간** 경우였다 — 게이트가
> 로컬과 CI로 갈려 있어서 로컬 초록이 CI를 증언하지 못했다. 같은 계급의 함정이다.
> 뒤엣것은 `verify`가 CI 게이트 전부를 흡수해 닫혔다(위 「명령」 절). **앞엣것은 아직
> 안 닫혔다** — 어느 명령도 `.app` 안을 세지 않으므로 위 `find`가 유일한 판정이다.
> 초록을 볼 때마다 **무엇에 대한 초록인지** 묻는 것이 두 경우에 공통 방어다.

성능 수집 경로 전체를 재현할 때는 macOS, Xcode 26.5, iOS 26.5 runtime, CocoaPods가 있는
환경에서 한 명령을 쓴다.

```sh
pnpm --filter @libitums/mobile performance:capture:smoke
pnpm --filter @libitums/mobile performance:capture:smoke -- --udid <Simulator-UDID>
```

첫 명령은 iPhone 17 Pro Simulator를 만들고 bundle·pod·Release build·install·capture·분석
뒤 삭제한다. 두 번째는 지정한 UDID만 사용하며 그 Simulator는 삭제하지 않는다. 둘 다
Rendering과 Memory 증거의 존재만 확인하고 수치 성능을 판정하지 않는다. 원시 캡처는
로그나 artifact로 올리지 않는다. 세부 수동 수집은
[`performance-analysis.md`](../performance-analysis.md)를 따른다
([ADR-0021 D3~D5](../adr/0021-performance-report-ci-automation.md)).

일반 Host build·install 절차는 다음과 같다.

```sh
pnpm bundle:host                                                  # build + 번들·Resource/static 자산 사본 복사
cd apps/ios && pod install                                        # 최초 1회
xcodebuild -workspace Host.xcworkspace -scheme Host \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' -derivedDataPath /tmp/dd build
xcrun simctl install booted /tmp/dd/Build/Products/Debug-iphonesimulator/Host.app
xcrun simctl launch booted com.libitum.host
```

**호스트 네이티브 테스트는 `pnpm verify` 밖이다.** `HostTests`(XCTest)는 macOS와 Xcode가
있어야 돌고, Linux CI가 도는 `verify`의 세 계층은 전부 JS 쪽이다
([ADR-0006 D4](../adr/0006-command-interface-and-test-layers.md)). **적히지 않으면 아무도
돌리지 않는다** — 그래서 여기 적는다. 호스트의 네이티브 파일을 고쳤으면 이것을 돌린다.

```sh
cd apps/ios
xcodebuild test -workspace Host.xcworkspace -scheme Host \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO
```

`Podfile`의 `HostTests`는 `Host` 안에서 `inherit! :search_paths`를 선언합니다.
`pod install`이 Debug·Release용 `Pods-HostTests.*.xcconfig`를 생성하고 테스트 타깃에
연결하므로 Lynx 헤더 경로를 프로젝트에 손으로 복구할 필요가 없습니다. 테스트는 앱에
링크된 SDK를 사용하며 부모의 정적 라이브러리를 중복 링크하지 않습니다.
의존성 변경 뒤에도 같은 `xcodebuild test` 명령으로 전체 HostTests를 실행합니다.

**번들을 어디서 읽나** — 빌드 구성이 가른다 (ADR-0012 D2).

| 구성    | 읽는 곳                                                   | 언제                                                                     |
| ------- | --------------------------------------------------------- | ------------------------------------------------------------------------ |
| Debug   | dev 서버 (`http://localhost:3000/main.lynx.bundle`)       | 호스트에서 화면을 만질 때. 네이티브 재빌드 없이 앱만 재시작하면 반영된다 |
| Release | 앱 번들 안의 `main.lynx.bundle`과 `Resource/static/` 자산 | 시연·판정. 사본을 읽으므로 **`pnpm bundle:host`를 거쳐야 한다**          |

> **`cp`를 손으로 하지 않는다.** `dev`와 `build`가 **같은 `dist/main.lynx.bundle`에 쓴다.**
> `build` 뒤에 `dev`를 한 번이라도 돌리면 그 파일이 dev 번들(10배 크기)로 덮이고,
> 그 상태로 복사하면 **Release 호스트가 dev 번들을 싣는다.** 화면은 떠서 티가 나지 않는다.
> `pnpm bundle:host`가 build와 복사를 붙여둔 이유가 이것이다.

포트가 다르거나 다른 기기의 서버를 볼 때는 실행 인자로 덮어쓴다.

```sh
xcrun simctl launch booted com.libitum.host --bundle-url=http://localhost:3001/main.lynx.bundle
```

Android 최소 호스트는 [`apps/android/README.md`](../../apps/android/README.md)의 Gradle 절차로
빌드한다. Debug는 `pnpm bundle:android` 뒤 `pnpm preview`가 제공하는 번들을 읽으며
에뮬레이터 기본 URL은 `http://10.0.2.2:3000/main.lynx.bundle`이다. Release는 복사된
APK 자산을 읽는다.

**영속성 확인** — 저장 → 완전 종료 → 재실행 → 읽기.

```sh
xcrun simctl terminate booted com.libitum.host
xcrun simctl launch booted com.libitum.host
```

값이 어디 있는지 보려면 (시뮬레이터를 지우지 않고 확인하는 방법):

```sh
C=$(xcrun simctl get_app_container booted com.libitum.host data)
plutil -p "$C/Library/Preferences/com.libitum.host.plist"
```

앱 자신의 데이터 컨테이너에 `libitum.` 접두사로 들어간다. **앱을 지우면 같이 사라진다.**

> **에러 경계가 한 번 잡히면 HMR로 복구되지 않는다.** 실패 화면이 그대로 남고, 코드를
> 고쳐도 화면이 바뀌지 않는다. **앱을 재시작하거나 화면의 재시도를 눌러야 한다.**
> 모르면 원인을 코드에서 찾게 되고, 코드는 이미 고쳐져 있어서 한참 헤맨다.
>
> **Xcode 정식 설치가 필요하다.** Command Line Tools만으로는 `simctl`이 없다.
> 설치 후 `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`와
> iOS 시뮬레이터 런타임 다운로드(Xcode → Settings → Components)가 각각 필요하다.

([ADR-0005 D3](../adr/0005-runtime-and-package-manager-versions.md),
[ADR-0014 D1](../adr/0014-design-system-consumption-verified.md),
[ADR-0017 D2·D3](../adr/0017-host-native-capabilities-and-audio.md))
