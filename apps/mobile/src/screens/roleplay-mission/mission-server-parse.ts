// 미션 서버 JSON → 앱 모양입니다(ADR-0193, 계약 `mission*.ts`). 순수 · 던지지 않음 — 모양이 틀리면 null.
// 계약 패키지의 zod 스키마는 앱 번들에 넣지 않습니다(메신저 `companion-parse.ts`와 같은 이유) — 화면이 읽는 칸만 손으로 봅니다.
// 단위 테스트가 계약 fixture · 스키마와 같은 결과인지 맞춰 봅니다(`mission-server-parse.unit.test.ts`).

import type { MissionSttResponse, MissionTtsResponse } from "@libitums/companion-contract";

import type {
  MissionFinishResponse,
  MissionHintResponse,
  MissionList,
  MissionStartResponse,
} from "./roleplay-mission.contract";

type Json = Record<string, unknown>;
type Kind = "string" | "number" | "boolean" | "array" | "object" | "string?" | "number?";

const recordOf = (value: unknown): Json | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : null;

const isKind = (value: unknown, kind: Kind): boolean => {
  switch (kind) {
    case "array":
      return Array.isArray(value);
    case "object":
      return recordOf(value) !== null;
    case "string?":
      return value === null || value === undefined || typeof value === "string";
    case "number?":
      return value === null || value === undefined || typeof value === "number";
    default:
      return typeof value === kind;
  }
};

/** 칸마다 모양을 봅니다 — 하나라도 틀리면 null. */
function shaped(value: unknown, shape: Readonly<Record<string, Kind>>): Json | null {
  const record = recordOf(value);
  if (record === null) return null;
  for (const key of Object.keys(shape)) {
    const kind = shape[key];
    if (kind === undefined || !isKind(record[key], kind)) return null;
  }
  return record;
}

/** 응답 본문 글자 → JSON. 비었거나 틀리면 null. */
export function jsonOf(text: string | null): unknown {
  if (text === null || text === "") return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** 오류 본문(`{ error, retryable, detail? }`)의 코드. 없으면 null. */
export function errorCodeOf(text: string | null): string | null {
  const body = recordOf(jsonOf(text));
  return typeof body?.error === "string" ? body.error : null;
}

const labelOk = (value: unknown): boolean => typeof recordOf(value)?.en === "string";

const goalsOk = (value: unknown, withDone: boolean): boolean =>
  Array.isArray(value) &&
  value.every((goal) => {
    const record = shaped(goal, { id: "string", required: "boolean" });
    return (
      record !== null && labelOk(record.label) && (!withDone || typeof record.done === "boolean")
    );
  });

const priceOk = (value: unknown): boolean =>
  shaped(value, { freeLeft: "number", cost: "number", balance: "number?" }) !== null;

/** `companion_list_missions()` — 스위치가 꺼졌거나 시험 계정이 아니면 서버가 빈 목록을 줍니다(그대로). */
export function missionListOf(text: string | null): MissionList | null {
  const body = shaped(jsonOf(text), { missions: "array", price: "object" });
  if (body === null || !priceOk(body.price)) return null;
  const missions = (body.missions as unknown[]).filter(
    (item) =>
      shaped(item, {
        id: "string",
        episodeId: "string",
        version: "number",
        title: "object",
        counterpartLabel: "string",
        goals: "array",
        turnLimit: "number",
        unlocked: "boolean",
      }) !== null && goalsOk(recordOf(item)?.goals, false),
  );
  const pending = Array.isArray(body.pendingReports)
    ? body.pendingReports.filter(
        (entry) => shaped(entry, { conversationId: "string", missionId: "string" }) !== null,
      )
    : undefined;
  return {
    ...(body as unknown as MissionList),
    missions: missions as MissionList["missions"],
    ...(pending === undefined ? {} : { pendingReports: pending as MissionList["pendingReports"] }),
  };
}

export function missionStartOf(text: string | null): MissionStartResponse | null {
  const body = shaped(jsonOf(text), {
    conversationId: "string",
    missionId: "string",
    title: "object",
    counterpart: "object",
    opening: "object",
    goals: "array",
    turnLimit: "number",
    turnsLeft: "number",
    hintsLeft: "number",
  });
  if (body === null || !goalsOk(body.goals, true)) return null;
  const opening = shaped(body.opening, { messageId: "string", ko: "string", en: "string" });
  const counterpart = shaped(body.counterpart, { label: "string" });
  return opening === null || counterpart === null ? null : (body as MissionStartResponse);
}

export function missionHintOf(text: string | null): MissionHintResponse | null {
  const body = shaped(jsonOf(text), {
    goalId: "string",
    ko: "string",
    roman: "string",
    meaning: "string",
    hintsLeft: "number",
    hintNo: "number?",
  });
  return body === null || body.ko === "" ? null : (body as MissionHintResponse);
}

const reportOk = (value: unknown): boolean =>
  shaped(value, {
    conversationId: "string",
    missionId: "string",
    outcome: "string",
    endReason: "string",
    totalScore: "number",
    taskScore: "number",
    accuracyScore: "number",
    expressionScore: "number",
    hintsUsed: "number",
    weights: "object",
    goals: "array",
    expressions: "array",
    corrections: "array",
    retry: "array",
    summary: "string",
  }) !== null;

export function missionFinishOf(text: string | null): MissionFinishResponse | null {
  const body = shaped(jsonOf(text), { status: "string" });
  if (body === null) return null;
  if (body.status === "graded")
    return reportOk(body.report) ? (body as MissionFinishResponse) : null;
  if (body.status === "abandoned")
    return typeof body.conversationId === "string" ? (body as MissionFinishResponse) : null;
  if (body.status === "grading_failed")
    return shaped(body, { conversationId: "string", retryable: "boolean", refunded: "boolean" }) ===
      null
      ? null
      : (body as MissionFinishResponse);
  return null;
}

export function missionSttOf(text: string | null): MissionSttResponse | null {
  const body = shaped(jsonOf(text), {
    text: "string",
    autoSend: "boolean",
    reason: "string",
    words: "array",
    features: "object",
  });
  return body === null || body.text === "" ? null : (body as MissionSttResponse);
}

export function missionTtsOf(text: string | null): MissionTtsResponse | null {
  const body = shaped(jsonOf(text), { url: "string", expiresAt: "string" });
  return body === null || !/^https?:\/\//.test(body.url as string)
    ? null
    : (body as MissionTtsResponse);
}
