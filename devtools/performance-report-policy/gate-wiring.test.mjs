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

// `run: |`처럼 여러 줄로 쓴 명령 안에 있어도 잡히게 파일 전체를 본다.
test("배선 3: workflow 어디에도 보고서 정책이 없다", () => {
  assert.equal(readFileSync(workflowPath, "utf8").includes("performance:reports:"), false);
});

// 크기 실측은 남는다. PR의 증감 댓글이 이 값으로 만들어진다. 크기로 막지는 않는다.
test("배선 4: scripts.verify가 번들 크기를 잰다", () => {
  assert.match(readPackageJson().scripts.verify, /pnpm size:check\b/);
});
