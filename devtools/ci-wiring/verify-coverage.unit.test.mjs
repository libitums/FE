// CI를 잡 여럿으로 나눈 뒤 생기는 위험은 하나입니다 — 검사가 조용히 빠지는 것입니다.
// `pnpm verify`는 로컬 한 줄로 남아 있고, CI는 그 안의 잎 명령을 나눠 돌립니다. 두 쪽이
// 어긋나면 로컬만 초록이거나 CI만 초록인 상태가 생기므로, 여기서 둘을 대조합니다.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const packageJson = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../package.json", import.meta.url)), "utf8"),
);
const workflowText = readFileSync(
  fileURLToPath(new URL("../../.github/workflows/verify.yml", import.meta.url)),
  "utf8",
);

/** `verify`가 부르는 pnpm 잎 명령입니다. `&&`로 이어진 사슬을 그대로 읽습니다. */
function verifyLeafCommands() {
  return packageJson.scripts.verify
    .split("&&")
    .map((part) => part.trim())
    .map((part) => part.replace(/^pnpm\s+/, ""))
    .filter(Boolean);
}

/**
 * 워크플로가 실제로 **실행하는** pnpm 명령입니다. 주석이나 YAML 키에 적힌 이름은 세지
 * 않습니다 — 「돈다」는 `run:` 안에 있을 때만 참입니다. 여러 줄 run 블록도 훑습니다.
 */
function workflowPnpmCommands() {
  const found = new Set();
  const lines = workflowText.split("\n");
  let runIndent = null;

  for (const line of lines) {
    if (/^\s*#/.test(line)) continue;

    const runStart = line.match(/^(\s*)-?\s*run:\s*(.*)$/);
    if (runStart) {
      const [, indent, rest] = runStart;
      // `run: |` 이면 뒤따르는 들여쓴 줄이 전부 명령입니다.
      runIndent = rest.trim() === "|" || rest.trim() === ">" ? indent.length : null;
      collect(rest, found);
      continue;
    }

    if (runIndent !== null) {
      const indent = line.match(/^\s*/)[0].length;
      if (line.trim() !== "" && indent <= runIndent) {
        runIndent = null;
        continue;
      }
      collect(line, found);
    }
  }
  return found;
}

function collect(text, found) {
  for (const match of text.matchAll(/pnpm\s+([a-z][\w:-]*)/g)) {
    found.add(match[1]);
  }
  // `pnpm --filter <pkg> <script>`는 `<pkg> <script>`로 셉니다. 잎을 쪼개 잡 여럿에 나눠
  // 돌 때(샤드) 그 조각이 이 모양입니다.
  for (const match of text.matchAll(/pnpm --filter (\S+) ([a-z][\w:-]*)/g)) {
    found.add(`${match[1]} ${match[2]}`);
  }
}

/**
 * 잎 하나가 CI에서 도는가. 그대로 돌거나, 그 스크립트의 `&&` 조각이 **전부** 돌면 참입니다.
 * 조각은 `pnpm <script>` 또는 `pnpm --filter <pkg> <script>`만 받습니다 — 그 밖의 셸 명령이
 * 섞인 잎은 쪼갤 수 없는 것으로 봅니다.
 */
function piecesOf(command) {
  const pieces = (packageJson.scripts[command] ?? "").split("&&").map((part) => part.trim());
  const named = pieces.map(
    (part) =>
      part
        .match(/^pnpm --filter (\S+) ([a-z][\w:-]*)$/)
        ?.slice(1)
        .join(" ") ?? part.match(/^pnpm ([a-z][\w:-]*)$/)?.[1],
  );
  return named.every(Boolean) && named.length > 1 ? named : null;
}

function runsInCi(command, ran) {
  if (ran.has(command)) return true;
  const pieces = piecesOf(command);
  return pieces !== null && pieces.every((piece) => ran.has(piece));
}

// CW1 — 이 파일의 존재 이유입니다. `verify`에 있는 검사가 CI 어딘가에서 돌아야 합니다.
test("CW1. verify가 부르는 검사를 CI가 모두 돈다", () => {
  const ran = workflowPnpmCommands();
  const missing = verifyLeafCommands().filter((command) => !runsInCi(command, ran));

  assert.deepEqual(
    missing,
    [],
    `CI가 돌지 않는 검사가 있습니다: ${missing.join(", ")}. 워크플로에 추가하거나 verify에서 빼십시오.`,
  );
});

// CW2 — 반대 방향입니다. CI에만 있고 로컬 `verify`에 없는 검사가 있으면 「로컬에서 초록이면
// CI도 초록」이 깨집니다. 커버리지는 게이트가 아니므로 예외로 둡니다.
test("CW2. CI가 도는 검사 가운데 verify 밖의 게이트가 없다", () => {
  // `test:merge`는 샤드 결과를 합쳐 보고할 뿐 새로 검사하지 않습니다.
  // `bundle:android`는 Android build 잡의 준비 단계입니다 — 로컬 `verify`가 Android SDK · JDK를 요구하지
  // 않게 verify 밖에 둡니다(그 잡이 검사하는 것은 Gradle 빌드입니다).
  const allowedOutsideVerify = new Set([
    "install",
    "@libitums/mobile test:merge",
    "bundle:android",
  ]);
  const leaves = new Set(
    verifyLeafCommands().flatMap((command) => [command, ...(piecesOf(command) ?? [])]),
  );

  const extra = [...workflowPnpmCommands()].filter(
    (command) => !leaves.has(command) && !allowedOutsideVerify.has(command),
  );

  assert.deepEqual(
    extra,
    [],
    `verify에 없는 검사가 CI에만 있습니다: ${extra.join(", ")}. verify에 넣거나 예외로 적으십시오.`,
  );
});

// CW3 · CW4 — 성능 보고서 정책 잡을 보던 검사였습니다. 그 잡은 없어졌습니다 (ADR-0221).
test("CW3. CI가 성능 보고서 정책을 부르지 않는다", () => {
  assert.equal(workflowText.includes("performance:reports:"), false);
});

// CW5 — 크기 검사는 산출물이 있어야 뜻이 있습니다. 빌드와 같은 잡에 있어야 합니다.
test("CW5. 번들 크기 검사가 빌드와 같은 잡에 있다", () => {
  const start = workflowText.indexOf("\n  build:");
  const next = workflowText.slice(start + 1).search(/\n {2}[\w-]+:\n/);
  const buildJob =
    next === -1 ? workflowText.slice(start) : workflowText.slice(start, start + 1 + next);

  assert.match(buildJob, /pnpm build/);
  assert.match(buildJob, /pnpm size:check/);
});
