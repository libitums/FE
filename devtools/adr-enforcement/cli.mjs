#!/usr/bin/env node

// ADR 강제 수단 색인을 만듭니다. `--write`를 주면 `docs/adr/enforcement.md`에 쓰고, 없으면
// 요약만 찍습니다. `--none`은 인용이 없는 ADR만 찍습니다.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildEnforcementIndex,
  extractAdrNumbers,
  parseAdr,
  renderEnforcementIndex,
} from "./index.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const adrDir = path.join(repoRoot, "docs/adr");
const outPath = path.join(adrDir, "enforcement.md");

const adrs = readdirSync(adrDir)
  .filter((name) => /^\d{4}-.*\.md$/.test(name))
  .sort()
  .map((name) => parseAdr(name, readFileSync(path.join(adrDir, name), "utf8")));

// 문서는 강제 수단이 아니고, 이 도구 자신의 테스트는 예시 번호를 담고 있어 뺍니다.
// `git grep`은 찾은 것이 없으면 1로 끝납니다. 그것은 오류가 아니라 「인용 없음」입니다.
function grepAdrFiles() {
  try {
    return execFileSync("git", ["grep", "-l", "-I", "-E", "ADR-[0-9]{1,4}", "--", "."], {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    if (error.status === 1) return "";
    throw error;
  }
}

const tracked = grepAdrFiles()
  .split("\n")
  .filter(
    (file) => file && !file.startsWith("docs/") && !file.startsWith("devtools/adr-enforcement/"),
  );

const references = tracked.map((file) => ({
  path: file,
  numbers: extractAdrNumbers(readFileSync(path.join(repoRoot, file), "utf8")),
}));

const index = buildEnforcementIndex({ adrs, references });
const none = index.filter((entry) => entry.kinds.length === 0);

if (process.argv.includes("--write")) {
  const date = new Date().toISOString().slice(0, 10);
  writeFileSync(outPath, renderEnforcementIndex(index, { date }));
  console.log(`docs/adr/enforcement.md를 썼습니다.`);
}

if (process.argv.includes("--none")) {
  for (const entry of none) console.log(`${entry.number}  ${entry.status}  ${entry.title}`);
}

console.log(`ADR ${index.length}건 · 인용 없음 ${none.length}건`);
