// `lint:motion` 명령 자체가 통합 경계입니다 — check.mjs를 자식 프로세스로 돌려 종료 코드와 출력을 봅니다.
// check.mjs는 대상 루트를 `이 파일 위치 ../..`로 정하므로, 위반을 만드는 케이스는 임시 디렉터리에
// check/policy/scan을 복사해 거기를 루트로 삼습니다. 저장소 파일은 건드리지 않습니다.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../..");
const roots = ["apps/mobile/src", "packages/ui-lynx/src", "apps/storybook-lynx/src"];
const narrativeBackground = "apps/mobile/src/screens/episode-narrative/narrative-background.css";
// 지표 모션의 연출 값 두 파일입니다(ADR-0064, 2026-10-16).
const statMotionFiles = [
  "apps/mobile/src/components/stat-chip-motion.css",
  "apps/mobile/src/screens/journey-map/journey-stat-modal-motion.css",
];
// 문화 카드 뒤집기의 가로 배율 시작 값 한 파일입니다(ADR-0072 정정 기록 2026-10-20).
const cultureCardFlip = "apps/mobile/src/screens/culture-card/culture-card-activity.css";
// 여정 맵 말풍선 · 노드 등장 모션의 연출 값(ADR-0077) — 오버슈트 scale · 숨쉬기 주기.
const sheetMotionFiles = [
  "apps/mobile/src/screens/journey-map/step-sheet-motion.css",
  "apps/mobile/src/screens/journey-map/journey-step-node-motion.css",
];
// 틀린 문제 다시 풀기 시작 배지의 튀어 듦 scale(1.06)(ADR-0058 적용 기록).
const reviewBadge = "apps/mobile/src/screens/learning/lesson-review-badge.css";
const unlimitedShine = "apps/mobile/src/components/unlimited-ticket-chip-motion.css";
// 주간 순위 화면의 등장 연출(사용자 결정 2026-11-22, ADR-0170 D12).
const rankingMotion = "apps/mobile/src/screens/ranking/ranking-motion.css";
const storyProgress = "apps/mobile/src/screens/messenger-chat/story-progress.css";
// 시간 값의 calc(var(…))를 Lynx가 0으로 읽어 토큰에 없는 차례 지연을 리터럴로 옮긴 두 파일(ADR-0212 개정 1).
const staggerLiteralFiles = [
  "apps/mobile/src/screens/launch/launch.css",
  "apps/mobile/src/screens/signup-reward/signup-reward.css",
];
// 롤플레이 Next 채움 2초(사용자 결정 2026-11-30, ADR-0201 D6 적용 2 개정).
const roleplayNextFill = "apps/mobile/src/screens/roleplay-story/roleplay-next-fill.css";

function runCheck(scriptPath) {
  const result = spawnSync(process.execPath, [scriptPath], { encoding: "utf8" });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

/** 임시 루트에 도구 셋을 복사하고 allowlist를 주어진 JSON으로 둡니다. */
function makeSandbox(allowlist) {
  const sandbox = mkdtempSync(path.join(tmpdir(), "motion-literals-"));
  const toolDir = path.join(sandbox, "devtools/motion-literals");
  mkdirSync(toolDir, { recursive: true });
  for (const file of ["check.mjs", "policy.mjs", "scan.mjs", "scan-source.mjs"]) {
    copyFileSync(path.join(here, file), path.join(toolDir, file));
  }
  writeFileSync(path.join(toolDir, "allowlist.json"), JSON.stringify(allowlist));
  // check.mjs는 apps/mobile 아래 의존성에서 typescript를 풀므로 샌드박스에도 같은 자리를 이어 둡니다.
  mkdirSync(path.join(sandbox, "apps/mobile"), { recursive: true });
  symlinkSync(
    path.join(repoRoot, "apps/mobile/node_modules"),
    path.join(sandbox, "apps/mobile/node_modules"),
  );
  return { sandbox, script: path.join(toolDir, "check.mjs") };
}

function makeEmptyRoots(sandbox) {
  for (const root of roots) {
    mkdirSync(path.join(sandbox, root), { recursive: true });
  }
}

test("[LM1′] 저장소 전체(CSS + 소스, scale-literal 포함)에 lint:motion을 돌리면 exit 0이다", () => {
  const { status, output } = runCheck(path.join(here, "check.mjs"));
  assert.equal(status, 0, output);
});

test("[LM1] allowlist는 narrative-background.css · 지표 모션 두 파일 · 문화 카드 뒤집기 · 등장 모션 두 파일 · 다시 풀기 배지 · 무제한 칩 빛 훑기 · 순위 모션 · 스토리 진행 막대 · 차례 지연 리터럴 두 파일 · 롤플레이 Next 채움이고 모두 실제로 존재한다", () => {
  const allowlist = JSON.parse(readFileSync(path.join(here, "allowlist.json"), "utf8"));
  assert.deepEqual(
    allowlist.map((entry) => entry.path),
    [
      narrativeBackground,
      ...statMotionFiles,
      cultureCardFlip,
      ...sheetMotionFiles,
      reviewBadge,
      unlimitedShine,
      rankingMotion,
      storyProgress,
      ...staggerLiteralFiles,
      roleplayNextFill,
    ],
  );
  for (const file of [
    narrativeBackground,
    ...statMotionFiles,
    cultureCardFlip,
    ...sheetMotionFiles,
    reviewBadge,
    unlimitedShine,
    rankingMotion,
    storyProgress,
    ...staggerLiteralFiles,
    roleplayNextFill,
  ]) {
    assert.ok(readFileSync(path.join(repoRoot, file), "utf8").length > 0, file);
  }
});

test("[LM2] 리터럴 duration · cubic-bezier · easing 키워드 · @media 각각이 exit 1과 규칙 이름을 낸다", () => {
  const cases = [
    { css: ".a { transition: opacity 150ms; }", rule: "time-literal" },
    {
      css: ".a { transition: opacity var(--libitum-x) cubic-bezier(0.2, 0, 0, 1); }",
      rule: "easing-function",
    },
    { css: ".a { animation: spin var(--libitum-x) ease-out; }", rule: "easing-keyword" },
    { css: "@media (prefers-reduced-motion: reduce) { .a { color: red; } }", rule: "media-query" },
  ];
  for (const { css, rule } of cases) {
    const { sandbox, script } = makeSandbox([]);
    try {
      makeEmptyRoots(sandbox);
      writeFileSync(path.join(sandbox, "packages/ui-lynx/src/probe.css"), css);
      const { status, output } = runCheck(script);
      assert.equal(status, 1, `${rule}: ${output}`);
      assert.match(output, new RegExp(`packages/ui-lynx/src/probe\\.css:1 ${rule} — `), output);
    } finally {
      rmSync(sandbox, { recursive: true, force: true });
    }
  }
});

test("[LM2] 모션 토큰 참조만 쓴 CSS는 통과한다(오탐 없음)", () => {
  const { sandbox, script } = makeSandbox([]);
  try {
    makeEmptyRoots(sandbox);
    writeFileSync(
      path.join(sandbox, "packages/ui-lynx/src/probe.css"),
      ".a { transition: opacity var(--libitum-motion-duration-d3) var(--libitum-motion-easing-standard); }",
    );
    const { status, output } = runCheck(script);
    assert.equal(status, 0, output);
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});

test("[LM3′] allowlist에서 narrative-background.css를 빼면 그 파일의 선언 23줄(위반 31건)로 exit 1이다", () => {
  const { sandbox, script } = makeSandbox([
    ...statMotionFiles.map((file) => ({ path: file, reason: "지표 모션 연출 값(ADR-0064)" })),
    { path: cultureCardFlip, reason: "문화 카드 뒤집기 가로 배율(ADR-0072)" },
    ...sheetMotionFiles.map((file) => ({ path: file, reason: "등장 모션 연출 값(ADR-0077)" })),
    { path: reviewBadge, reason: "다시 풀기 배지 튀어 듦(ADR-0058)" },
    { path: unlimitedShine, reason: "무제한 칩 빛 훑기 주기(ADR-0115)" },
    { path: rankingMotion, reason: "순위 화면 등장 연출 값(ADR-0170 D12)" },
    { path: storyProgress, reason: "스토리 진행 막대 6초(ADR-0178 D4)" },
    ...staggerLiteralFiles.map((file) => ({
      path: file,
      reason: "토큰에 없는 차례 지연(ADR-0212 개정 1)",
    })),
    { path: roleplayNextFill, reason: "롤플레이 Next 채움 2초(ADR-0201 D6 적용 2 개정)" },
  ]);
  try {
    for (const root of roots) {
      const target = path.join(sandbox, root);
      mkdirSync(path.dirname(target), { recursive: true });
      symlinkSync(path.join(repoRoot, root), target);
    }
    const { status, output } = runCheck(script);
    assert.equal(status, 1, output);
    const lines = output.split("\n").filter((line) => line.startsWith("- "));
    for (const line of lines) {
      assert.ok(line.startsWith(`- ${narrativeBackground}:`), line);
    }
    // 실측(2026-10-10): 위반 31건 = time-literal 10 + easing-keyword 8 + scale-literal 13.
    // 한 선언 줄에 time-literal · easing-keyword가 함께 나오므로 서로 다른 선언 줄은 23이다
    // (time/easing 10줄 + scale 13줄).
    assert.equal(lines.length, 31, output);
    const declarationLines = new Set(lines.map((line) => line.match(/css:(\d+) /)?.[1]));
    assert.equal(declarationLines.size, 23, output);
    assert.equal(lines.filter((line) => line.includes(" scale-literal — ")).length, 13, output);
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});

/** 샌드박스에 빈 뿌리를 만들고 파일 하나를 둔 채 check를 돌립니다. */
function runWithProbe(relativePath, content) {
  const { sandbox, script } = makeSandbox([]);
  try {
    makeEmptyRoots(sandbox);
    writeFileSync(path.join(sandbox, relativePath), content);
    return runCheck(script);
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

test("[LM2′] 샌드박스 CSS의 scale(0.9)는 exit 1과 scale-literal로 걸린다", () => {
  const { status, output } = runWithProbe(
    "packages/ui-lynx/src/probe.css",
    ".a { transform: scale(0.9); }",
  );
  assert.equal(status, 1, output);
  assert.match(
    output,
    /packages\/ui-lynx\/src\/probe\.css:1 scale-literal — scale\(0\.9\)/,
    output,
  );
});

test("[LM5] 샌드박스 tsx의 inline transition 리터럴은 exit 1과 time-literal로 걸린다", () => {
  const { status, output } = runWithProbe(
    "packages/ui-lynx/src/probe.tsx",
    'export const A = () => <view style={{ transition: "opacity 150ms" }} />;\n',
  );
  assert.equal(status, 1, output);
  assert.match(output, /packages\/ui-lynx\/src\/probe\.tsx:\d+ time-literal — 150ms/, output);
});

test("[LM6] 토큰 참조만 쓴 inline style(객체 · 문자열)은 exit 0이다", () => {
  const token = "var(--libitum-motion-duration-d2) var(--libitum-motion-easing-linear)";
  const { status, output } = runWithProbe(
    "packages/ui-lynx/src/probe.tsx",
    [
      `export const A = () => <view style={{ transition: "opacity ${token}" }} />;`,
      `export const B = () => <view style="transition: opacity ${token}" />;`,
      "",
    ].join("\n"),
  );
  assert.equal(status, 0, output);
});

test("[LM7] probe.test.tsx · probe.d.ts는 리터럴이 있어도 검사에서 제외된다", () => {
  const literal = 'export const A = () => <view style={{ transition: "opacity 150ms" }} />;\n';
  for (const name of ["probe.test.tsx", "probe.d.ts"]) {
    const { status, output } = runWithProbe(`packages/ui-lynx/src/${name}`, literal);
    assert.equal(status, 0, `${name}: ${output}`);
  }
});

test("[LM4] lint 사슬은 lint:motion을, test 사슬은 test:motion-literals를 부른다", () => {
  const { scripts } = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  // 루트 `test`는 devtools 검사를 `test:rest`를 거쳐 부른다(CI가 mobile만 샤드로 떼어 간다).
  const chain = (name) =>
    scripts[name]
      .split("&&")
      .map((part) => part.trim())
      .flatMap((part) => (part === "pnpm test:rest" ? chain("test:rest") : [part]));
  assert.ok(chain("lint").includes("pnpm lint:motion"));
  assert.ok(chain("test").includes("pnpm test:motion-literals"));
  assert.equal(scripts["lint:motion"], "node devtools/motion-literals/check.mjs");
  assert.match(scripts["test:motion-literals"], /devtools\/motion-literals\/\*\.test\.mjs/);
});
