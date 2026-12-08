#!/usr/bin/env node

// 빌드 산출물의 크기를 재고 참고선과 나란히 보입니다. `pnpm build` 뒤에 돌립니다.
// 실패하는 것은 산출물이 없을 때뿐입니다 — 참고선을 넘은 것은 알리기만 합니다(ADR-0221 D4).

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { blockingViolations, evaluateBundleBudget, formatBytes, parseBudget } from "./budget.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const budgetPath = path.join(repoRoot, "devtools/bundle-size/budget.json");

// 폴더를 가리키면 그 아래 파일 크기를 전부 더합니다 — 그림처럼 파일 수가 늘어나는 자리는
// 파일 하나가 아니라 합계를 지켜야 합니다.
function sizeOf(relativePath) {
  const absolute = path.join(repoRoot, relativePath);
  let stats;
  try {
    stats = statSync(absolute);
  } catch {
    return undefined;
  }
  if (!stats.isDirectory()) return stats.size;

  let total = 0;
  for (const entry of readdirSync(absolute, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    total += statSync(path.join(entry.parentPath, entry.name)).size;
  }
  return total;
}

const targets = parseBudget(JSON.parse(readFileSync(budgetPath, "utf8")));
const sizes = new Map();
for (const target of targets) {
  const size = sizeOf(target.path);
  if (size !== undefined) sizes.set(target.path, size);
}

const { ok, results, violations } = evaluateBundleBudget({ targets, sizes });

// PR 증감 보고(ADR-0149)가 쓸 실측입니다. `BUNDLE_SIZES_OUT`을 주면 `{경로: 바이트}`로 남깁니다.
if (process.env.BUNDLE_SIZES_OUT) {
  writeFileSync(
    process.env.BUNDLE_SIZES_OUT,
    `${JSON.stringify(Object.fromEntries(sizes), null, 2)}\n`,
  );
}

console.log("번들 크기 (참고선 대비)");
for (const result of results) {
  const mark = result.status === "ok" ? "안  " : result.status === "over" ? "넘음" : "산출물 없음";
  console.log(
    `  ${mark}  ${result.path} — ${formatBytes(result.actualBytes)} / ${formatBytes(result.maxBytes)}`,
  );
}

if (ok) {
  process.exit(0);
}

for (const violation of violations) {
  if (violation.status !== "over") continue;
  const over = violation.actualBytes - violation.maxBytes;
  console.warn(
    `알림: ${violation.path}가 참고선을 ${formatBytes(over)} 넘었습니다. 막지 않습니다 — PR의 「번들 크기」 댓글에서 증감을 보십시오.`,
  );
}

const blocking = blockingViolations(violations);
if (blocking.length === 0) {
  process.exit(0);
}

for (const violation of blocking) {
  console.error(`- ${violation.path}: 산출물이 없습니다. \`pnpm build\`를 먼저 돌리십시오.`);
}
process.exit(1);
