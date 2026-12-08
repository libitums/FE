// ADR마다 그 결정을 강제하는 자리가 있는지 셉니다. 파일을 읽지 않고 목록만 받아 판정합니다 —
// 읽는 일은 `cli.mjs`가 집니다.
//
// 세는 것은 **인용**입니다. 테스트 · 검사 도구 · CI가 ADR 번호를 적어 둔 자리입니다. 인용이
// 있다고 그 결정이 강제되는 것은 아니고, 번호 없이 강제하는 검사는 여기 잡히지 않습니다.
// 그래서 이 표는 근사치이고, 「없음」은 「강제 수단이 없다」가 아니라 「찾지 못했다」입니다.

/** 인용이 어떤 종류의 자리에 있는지 가릅니다. 강제 수단이 아닌 자리는 `source`입니다. */
export function classifyPath(path) {
  if (path.startsWith(".github/workflows/")) return "ci";
  if (
    /\.(test|spec)\.[cm]?[jt]sx?$/.test(path) ||
    /(^|\/)(e2e|HostTests|androidTest)\//.test(path) ||
    /(^|\/)src\/test\//.test(path) ||
    /Tests?\.(swift|kt)$/.test(path)
  ) {
    return "test";
  }
  // 저장소의 검사 도구(lint · 크기 · 배선)는 devtools 아래에 있습니다.
  if (path.startsWith("devtools/") || path === ".oxlintrc.json") return "tool";
  return "source";
}

/** 글에서 ADR 번호를 뽑습니다. 네 자리로 맞춥니다. */
export function extractAdrNumbers(text) {
  const found = new Set();
  for (const match of text.matchAll(/\bADR-(\d{1,4})(?!\d)/g)) {
    found.add(match[1].padStart(4, "0"));
  }
  return [...found];
}

/** ADR 파일의 첫 제목과 상태 줄을 읽습니다. 상태가 없으면 「표시 없음」입니다. */
export function parseAdr(fileName, text) {
  const number = fileName.slice(0, 4);
  const heading = text.split("\n").find((line) => line.startsWith("# ")) ?? "";
  const title = heading
    .replace(/^#\s*/, "")
    .replace(/^ADR-\d+\s*[:—-]\s*/, "")
    .trim();
  const statusLine = text.split("\n").find((line) => /^-\s*상태\s*:/.test(line)) ?? "";
  const status =
    statusLine
      .replace(/^-\s*상태\s*:\s*/, "")
      .replace(/\*\*/g, "")
      .trim()
      .split(/[\s(（⟨—,.·]/)[0] || "표시 없음";
  return { fileName, number, title, status };
}

const KINDS = ["test", "tool", "ci"];

/**
 * ADR 목록과 인용 목록을 받아 ADR마다 강제 수단을 냅니다.
 *
 * 같은 번호를 쓰는 ADR이 둘이면 인용이 어느 쪽 것인지 알 수 없습니다. 둘 다에 붙이고
 * `sharedNumber`로 표시합니다.
 * @param {{ adrs: ReturnType<typeof parseAdr>[], references: { path: string, numbers: string[] }[] }} input
 */
export function buildEnforcementIndex({ adrs, references }) {
  const byNumber = new Map();
  for (const { path, numbers } of references) {
    const kind = classifyPath(path);
    if (!KINDS.includes(kind)) continue;
    for (const number of numbers) {
      if (!byNumber.has(number)) byNumber.set(number, { test: [], tool: [], ci: [] });
      byNumber.get(number)[kind].push(path);
    }
  }
  const counts = new Map();
  for (const adr of adrs) counts.set(adr.number, (counts.get(adr.number) ?? 0) + 1);

  return adrs.map((adr) => {
    const found = byNumber.get(adr.number) ?? { test: [], tool: [], ci: [] };
    const kinds = KINDS.filter((kind) => found[kind].length > 0);
    return {
      ...adr,
      kinds,
      files: Object.fromEntries(KINDS.map((kind) => [kind, [...found[kind]].sort()])),
      sharedNumber: counts.get(adr.number) > 1,
    };
  });
}

const KIND_LABEL = { test: "테스트", tool: "검사 도구", ci: "CI" };

/** 표의 칸을 깨는 글자를 지웁니다. */
function cell(value) {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

/** 색인을 Markdown으로 냅니다. `date`는 호출한 쪽이 줍니다 — 여기서 시계를 읽지 않습니다. */
export function renderEnforcementIndex(index, { date }) {
  const none = index.filter((entry) => entry.kinds.length === 0);
  const count = (kind) => index.filter((entry) => entry.kinds.includes(kind)).length;
  const lines = [
    "# ADR 강제 수단 색인",
    "",
    `${date}에 \`pnpm adr:enforcement --write && pnpm format\`으로 만든 표입니다. 손으로 고치지 않습니다. 검사로 지키지 않으므로 시간이 지나면 낡습니다 — 볼 때 다시 만드십시오.`,
    "",
    "## 읽는 법",
    "",
    "- **세는 것은 인용입니다.** 테스트 · 검사 도구(`devtools/`) · CI 설정이 ADR 번호를 적어 둔 자리를 셉니다.",
    "- **인용이 있다고 그 결정이 강제되는 것은 아닙니다.** 테스트가 번호를 주석에 적었을 뿐일 수 있습니다.",
    "- **「없음」은 「찾지 못했다」입니다.** 번호를 적지 않고 강제하는 검사는 여기 잡히지 않습니다.",
    "- 제품 코드의 주석에 있는 인용은 세지 않습니다. 강제 수단이 아닙니다.",
    "- 같은 번호를 쓰는 ADR이 둘이면 인용이 어느 쪽 것인지 알 수 없어 둘 다에 붙이고 「번호 겹침」으로 표시합니다.",
    "",
    "## 요약",
    "",
    "| 구분 | ADR 수 |",
    "|---|--:|",
    `| 전체 | ${index.length} |`,
    `| 테스트가 인용 | ${count("test")} |`,
    `| 검사 도구가 인용 | ${count("tool")} |`,
    `| CI가 인용 | ${count("ci")} |`,
    `| 없음 | ${none.length} |`,
    "",
    "## 없음 — 테스트 · 검사 도구 · CI 어디에도 인용이 없는 ADR",
    "",
    "| ADR | 상태 | 제목 |",
    "|---|---|---|",
    ...none.map(
      (entry) =>
        `| [${entry.number}](${entry.fileName}) | ${cell(entry.status)} | ${cell(entry.title)} |`,
    ),
    "",
    "## 전체",
    "",
    "| ADR | 상태 | 강제 수단 | 제목 |",
    "|---|---|---|---|",
    ...index.map((entry) => {
      const means =
        entry.kinds.length === 0
          ? "없음"
          : entry.kinds
              .map((kind) => `${KIND_LABEL[kind]} ${entry.files[kind].length}`)
              .join(" · ");
      const shared = entry.sharedNumber ? " (번호 겹침)" : "";
      return `| [${entry.number}](${entry.fileName}) | ${cell(entry.status)} | ${means}${shared} | ${cell(entry.title)} |`;
    }),
    "",
  ];
  return lines.join("\n");
}
