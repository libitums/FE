import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { signIn, startTestDatabase } from "./postgres.test-support";

// 미션 장면 그림(20270201, ADR-0193 개정 2026-11-30): 정의의 `sceneArt`가 목록(`companion_list_missions`)의 미션 칸에 그대로
// 실린다. 칸이 없는 정의는 null — 앱은 앱 표 → 표지 순서로 대체한다.
const learner = "00000000-0000-4000-8000-0000000000f1";
const art = { path: "content/images/u01-water/pre-5.webp", zoom: 1.1, shiftY: 0 };
const definition = (id: string, extra: object) => ({
  id,
  episodeId: id,
  version: 1,
  title: { en: "Pay at the store" },
  scene: "편의점 계산대.",
  counterpart: { label: "점원", role: "점원.", relation: "손님.", register: "존댓말." },
  opening: { ko: "봉투 드릴까요?", roman: "bongtu deurilkkayo?", en: "Would you like a bag?" },
  goals: [{ id: "bag", required: true, label: { en: "Bag" }, criteria: "봉투에 답했다." }],
  targetExpressions: [],
  turnLimit: 3,
  ...extra,
});

let db: Awaited<ReturnType<typeof startTestDatabase>>;
let server: Awaited<ReturnType<typeof db.connect>>;
let app: Awaited<ReturnType<typeof db.connect>>;

beforeAll(async () => {
  db = await startTestDatabase();
  server = await db.connect();
  await server.query("set role service_role");
  app = await db.connect();
  for (const mission of [definition("u01-water", { sceneArt: art }), definition("u02-bus", {})])
    await server.query("select public.companion_upsert_mission($1::jsonb)", [
      JSON.stringify(mission),
    ]);
}, 90_000);
afterAll(async () => {
  await db?.close();
});
beforeEach(async () => {
  await app.query("reset role");
  await db.admin.query("truncate auth.users cascade");
  await db.admin.query(
    `insert into auth.users (id, email, raw_app_meta_data) values ($1, 'a@libitum.test', '{"duru_tester":"true"}')`,
    [learner],
  );
  await db.admin.query(
    "update companion.settings set missions_enabled = true, missions_testers_only = true",
  );
  await db.admin.query("update companion.missions set enabled = true");
});

test("MSA1. 목록의 미션 칸에 정의의 sceneArt가 그대로 실리고, 칸이 없는 정의는 null", async () => {
  await signIn(app, learner);
  const list = (await app.query("select public.companion_list_missions() as r")).rows[0].r as {
    missions: { id: string; sceneArt: unknown }[];
  };
  const byId = Object.fromEntries(list.missions.map((mission) => [mission.id, mission.sceneArt]));
  expect(byId).toEqual({ "u01-water": art, "u02-bus": null });
});
