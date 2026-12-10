import assert from "node:assert/strict";
import test from "node:test";

import {
  buildEnforcementIndex,
  classifyPath,
  extractAdrNumbers,
  parseAdr,
  renderEnforcementIndex,
} from "./index.mjs";

// AE1 — 강제 수단인 자리와 아닌 자리를 가릅니다. 제품 코드의 주석은 강제 수단이 아닙니다.
test("AE1. 경로를 테스트 · 검사 도구 · CI · 그 밖으로 가른다", () => {
  assert.equal(classifyPath("apps/mobile/src/a/b.unit.test.tsx"), "test");
  assert.equal(classifyPath("apps/landing/e2e/try.spec.ts"), "test");
  assert.equal(classifyPath("apps/ios/HostTests/StoreTests.swift"), "test");
  assert.equal(classifyPath("apps/android/app/src/test/java/a/B.kt"), "test");
  assert.equal(classifyPath("src/test/java/a/B.kt"), "test");
  // 검사 도구의 테스트는 테스트입니다.
  assert.equal(classifyPath("devtools/bundle-size/budget.unit.test.mjs"), "test");
  assert.equal(classifyPath("devtools/ui-copy-literals/check.mjs"), "tool");
  assert.equal(classifyPath(".github/workflows/verify.yml"), "ci");
  assert.equal(classifyPath("apps/mobile/src/app/App.tsx"), "source");
  assert.equal(classifyPath("apps/mobile/lynx.config.ts"), "source");
});

// AE2 — 번호를 네 자리로 맞춥니다. 다섯 자리 숫자의 앞 네 자리를 번호로 읽지 않습니다.
test("AE2. 글에서 ADR 번호를 뽑아 네 자리로 맞춘다", () => {
  assert.deepEqual(extractAdrNumbers("ADR-0149 D2, ADR-21, 다시 ADR-0149"), ["0149", "0021"]);
  assert.deepEqual(extractAdrNumbers("ADR-12345"), []);
  assert.deepEqual(extractAdrNumbers("결정 0149"), []);
  // 다른 낱말의 일부는 인용이 아닙니다. 한글 뒤에 붙은 것은 인용입니다.
  assert.deepEqual(extractAdrNumbers("QUADR-0001"), []);
  assert.deepEqual(extractAdrNumbers("이것은ADR-0001의"), ["0001"]);
});

// AE3 — 제목과 상태를 읽습니다. 상태 줄의 굵은 표시 · 날짜 · 설명은 버립니다.
test("AE3. ADR의 제목과 상태를 읽는다", () => {
  assert.deepEqual(
    parseAdr("0149-bundle.md", "# ADR-0149: 번들 크기\n\n- 상태: **채택** (2026-11-15)\n"),
    {
      fileName: "0149-bundle.md",
      number: "0149",
      title: "번들 크기",
      status: "채택",
    },
  );
  assert.equal(parseAdr("0021-ci.md", "# ADR-0021 — CI\n\n- 상태: 제안\n").title, "CI");
  assert.equal(parseAdr("0001-x.md", "# 제목만\n").status, "표시 없음");
});

const adrs = [
  { fileName: "0001-a.md", number: "0001", title: "A", status: "채택" },
  { fileName: "0002-b.md", number: "0002", title: "B", status: "채택" },
  { fileName: "0002-c.md", number: "0002", title: "C", status: "제안" },
  { fileName: "0003-d.md", number: "0003", title: "D", status: "채택" },
];

// AE4 — 제품 코드에만 인용이 있으면 강제 수단이 없는 것입니다.
test("AE4. 테스트 · 검사 도구 · CI의 인용만 강제 수단으로 센다", () => {
  const index = buildEnforcementIndex({
    adrs,
    references: [
      { path: "apps/mobile/src/x.unit.test.ts", numbers: ["0001"] },
      { path: "devtools/x/check.mjs", numbers: ["0001"] },
      { path: "apps/mobile/src/x.ts", numbers: ["0003"] },
    ],
  });

  assert.deepEqual(index[0].kinds, ["test", "tool"]);
  assert.deepEqual(index[3].kinds, []);
});

// AE5 — 번호가 겹치면 인용이 어느 쪽 것인지 알 수 없습니다. 한쪽에만 붙이면 다른 쪽이
// 「없음」으로 잘못 나옵니다.
test("AE5. 번호가 겹치는 ADR은 둘 다에 붙이고 표시한다", () => {
  const index = buildEnforcementIndex({
    adrs,
    references: [{ path: ".github/workflows/verify.yml", numbers: ["0002"] }],
  });

  assert.deepEqual(
    index.map((entry) => [entry.fileName, entry.kinds, entry.sharedNumber]),
    [
      ["0001-a.md", [], false],
      ["0002-b.md", ["ci"], true],
      ["0002-c.md", ["ci"], true],
      ["0003-d.md", [], false],
    ],
  );
});

// AE6 — 표는 근사치입니다. 읽는 사람이 「없음」을 「강제 수단이 없다」로 읽지 않게 적습니다.
test("AE6. 표에 요약 · 없음 목록 · 읽는 법을 싣는다", () => {
  const index = buildEnforcementIndex({
    adrs,
    references: [{ path: "apps/mobile/src/x.unit.test.ts", numbers: ["0001"] }],
  });
  const text = renderEnforcementIndex(index, { date: "2026-12-08" });

  assert.match(text, /2026-12-08/);
  assert.match(text, /\| 전체 \| 4 \|/);
  assert.match(text, /\| 없음 \| 3 \|/);
  assert.match(text, /「없음」은 「찾지 못했다」입니다/);
  assert.match(text, /\| \[0001\]\(0001-a\.md\) \| 채택 \| 테스트 1 \| A \|/);
  assert.match(text, /\| \[0002\]\(0002-b\.md\) \| 채택 \| 없음 \(번호 겹침\) \| B \|/);
});

// 제목에 세로줄이 있으면 표의 칸이 밀립니다.
test("AE7. 제목의 세로줄을 표가 깨지지 않게 적는다", () => {
  const index = buildEnforcementIndex({
    adrs: [{ fileName: "0009-x.md", number: "0009", title: "a | b", status: "채택" }],
    references: [],
  });

  assert.match(renderEnforcementIndex(index, { date: "2026-12-08" }), /a \\\| b/);
});
