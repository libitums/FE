import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const packageJsonPath = fileURLToPath(new URL("../../package.json", import.meta.url));
const workflowPath = fileURLToPath(new URL("../../.github/workflows/verify.yml", import.meta.url));

function readPackageJson() {
  return JSON.parse(readFileSync(packageJsonPath, "utf8"));
}

// 변경마다 보고서를 요구했더니 기록 563건 가운데 517건이 「미측정」을 담았다. 보고서 정책은 머지
// 게이트가 아니라 성능 작업을 할 때 손으로 부르는 감사 도구다 (ADR-0221).
test("배선 1: scripts.verify가 보고서 정책을 부르지 않는다", () => {
  assert.doesNotMatch(readPackageJson().scripts.verify, /performance:reports:/);
});

test("배선 2: 감사 명령 둘은 남아 있다", () => {
  const { scripts } = readPackageJson();

  assert.match(
    scripts["performance:reports:gate"] ?? "",
    /devtools\/performance-report-policy\/gate\.mjs\b/,
  );
  assert.match(
    scripts["performance:reports:check"] ?? "",
    /devtools\/performance-report-policy\/check\.mjs\b/,
  );
});

test("배선 3: workflow의 어떤 run: 줄도 보고서 정책을 부르지 않는다", () => {
  const runLines = readFileSync(workflowPath, "utf8")
    .split("\n")
    .filter((line) => /^\s*run:\s*/.test(line));

  assert.deepEqual(
    runLines.filter((line) => line.includes("performance:reports:")),
    [],
  );
});

// 크기 천장은 남는다. 성능 쪽에서 머지를 막는 검사는 이것 하나다.
test("배선 4: scripts.verify가 번들 크기 천장을 본다", () => {
  assert.match(readPackageJson().scripts.verify, /pnpm size:check\b/);
});
