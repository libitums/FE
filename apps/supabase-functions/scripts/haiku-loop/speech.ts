// 말 단계 요청 대본 대화(ADR-0218) — `data/speech-scenarios.json`의 학습자 말을 차례로 보내고(`turn.ts` 그대로 — 운영 턴의 답 부분과 같다),
// 답마다 기대 말 단계(polite · banmal)와 견준 코드 판정을 남긴다. 판정은 문장 끝 꼴로 보는 대략값이고, 최종은 Opus 채점(`speech-pack.py`)이다.
//
//   run speech --out <폴더> --label new --models haiku@medium,sonnet@low [--samples 2] [--runner <다른 트리의 run>] [--only A1,A2] [--concurrency 8]
//   run speech --summary <폴더>    — 이미 돈 대화로 표만 다시
//
// 기준선(옛 프롬프트)은 그 트리의 `run`을 `--runner`로 준다 — 옛 `turn.ts`는 `--pref` · `--intimacy`를 모르고 무시한다(요청을 저장하지 않는다).

import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

import { argValue, here } from "./lib.ts";
import { judgeLevel } from "./speech-level-check.ts";

const run = promisify(execFile);

type Scenario = {
  id: string;
  character: string;
  speech: string;
  intimacy: number;
  turns: [string, "polite" | "banmal", string][];
};
type Segment = { kind: string; text: string };
type Conv = {
  model: string;
  turns: {
    user: string;
    reply: Segment[];
    speechRequest?: string | null;
    stateMissing?: boolean;
    cost: number;
  }[];
};

const scenarios = (
  JSON.parse(readFileSync(join(here, "data/speech-scenarios.json"), "utf8")) as {
    scenarios: Scenario[];
  }
).scenarios;

function summarize(out: string) {
  const rows: Record<string, Record<string, number>> = {};
  const add = (arm: string, key: string) => {
    rows[arm] ??= {};
    rows[arm]![key] = (rows[arm]![key] ?? 0) + 1;
  };
  let cost = 0;
  for (const arm of readdirSync(out).filter((d) => !d.includes(".") && d !== "judge")) {
    for (const file of readdirSync(join(out, arm)).filter((f) => f.endsWith(".json"))) {
      const conv = JSON.parse(readFileSync(join(out, arm, file), "utf8")) as Conv;
      const scenario = scenarios.find((s) => file.startsWith(`${s.id}__`));
      if (!scenario) continue;
      let afterRequest = false;
      conv.turns.forEach((turn, index) => {
        cost += turn.cost ?? 0;
        const [, expect, kind] = scenario.turns[index] ?? [];
        if (!expect) return;
        const verdict = judgeLevel(turn.reply, expect);
        const bucket =
          kind === "request"
            ? "요청 턴"
            : kind === "fixed"
              ? "고정 인물 요청"
              : kind === "nonrequest"
                ? "요청 아닌 말"
                : afterRequest
                  ? "요청 뒤 턴"
                  : "요청 전 턴";
        if (kind === "request") afterRequest = true;
        add(arm, `${bucket}:${verdict}`);
        add(arm, `${bucket}:n`);
        if (turn.stateMissing) add(arm, "상태 줄 없음");
        add(arm, `말풍선${Math.min(4, turn.reply.length)}`);
        add(arm, "턴");
      });
    }
  }
  const buckets = ["요청 턴", "요청 뒤 턴", "고정 인물 요청", "요청 아닌 말", "요청 전 턴"];
  const lines: string[] = [];
  for (const [arm, r] of Object.entries(rows).sort()) {
    const parts = buckets.map((b) => {
      const n = r[`${b}:n`] ?? 0;
      return `${b} ${r[`${b}:ok`] ?? 0}/${n}(섞임 ${r[`${b}:mixed`] ?? 0} · 반대 ${r[`${b}:wrong`] ?? 0} · 모름 ${r[`${b}:unknown`] ?? 0})`;
    });
    const t = r["턴"] ?? 1;
    const bub = [1, 2, 3, 4].map((k) => `${Math.round((100 * (r[`말풍선${k}`] ?? 0)) / t)}`);
    lines.push(
      `${arm}: ${parts.join(" · ")} · 말풍선 1/2/3/4+ = ${bub.join("/")}% · 상태 줄 없음 ${r["상태 줄 없음"] ?? 0}/${t}`,
    );
  }
  lines.push(`비용 합 $${cost.toFixed(4)}`);
  writeFileSync(join(out, "summary.txt"), `${lines.join("\n")}\n`);
  console.log(lines.join("\n"));
}

if (process.argv.includes("--summary")) {
  summarize(argValue("summary"));
} else {
  const out = argValue("out");
  const label = argValue("label");
  const models = argValue("models").split(",");
  const samples = Number(argValue("samples", "2"));
  const runner = argValue("runner", join(here, "run"));
  const only = argValue("only", "");
  const concurrency = Number(argValue("concurrency", "8"));
  const jobs: { scenario: Scenario; model: string; path: string }[] = [];
  for (const model of models)
    for (const scenario of scenarios.filter(
      (s) => only === "" || only.split(",").some((p) => s.id.startsWith(p)),
    ))
      for (let k = 1; k <= samples; k += 1) {
        const dir = join(out, `${label}-${model}`);
        mkdirSync(dir, { recursive: true });
        jobs.push({ scenario, model, path: join(dir, `${scenario.id}__s${k}.json`) });
      }
  const queue = [...jobs];
  const failures: string[] = [];
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const { scenario, model, path } = job;
        if (existsSync(path)) {
          const done = JSON.parse(readFileSync(path, "utf8")) as Conv;
          if (done.turns.length >= scenario.turns.length) continue;
        }
        try {
          await run(runner, [
            "turn",
            "new",
            "--conv",
            path,
            "--character",
            scenario.character,
            "--model",
            model,
            "--speech",
            scenario.speech,
            "--intimacy",
            String(scenario.intimacy),
            "--force",
          ]);
          for (const [text] of scenario.turns)
            await run(runner, ["turn", "say", "--conv", path, "--text", text], {
              timeout: 180_000,
            });
        } catch (error) {
          failures.push(`${path}: ${String(error).slice(0, 200)}`);
        }
      }
    }),
  );
  if (failures.length > 0) console.error(failures.join("\n"));
  summarize(out);
}
