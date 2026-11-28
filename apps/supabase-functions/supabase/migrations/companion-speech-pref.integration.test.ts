import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { signIn, startTestDatabase } from "./postgres.test-support";

// 20270129(ADR-0218): 학습자가 청한 말 단계 — 턴 마무리가 `relationships.speech_pref`에 적고, 다음 턴 시작 · 선톡 맥락이 돌려준다.
// 인물마다 따로이고, 대화 비우기가 지운다. 친밀도 단계(`speech_level`)는 건드리지 않는다.
const member = "00000000-0000-4000-8000-000000000002";

let db: Awaited<ReturnType<typeof startTestDatabase>>;
let server: Awaited<ReturnType<typeof db.connect>>;
let app: Awaited<ReturnType<typeof db.connect>>;

type Begun = {
  result: string;
  userMessageId: string;
  holdId: string;
  speechLevel: string;
  speechPref?: string | null;
};

async function begin(character: string): Promise<Begun> {
  const result = await server.query(
    "select public.companion_begin_turn($1, $2, gen_random_uuid(), '안녕하세요', 'text', 20, null, now()) as t",
    [member, character],
  );
  return result.rows[0].t as Begun;
}

/** 턴 하나를 끝낸다. `request`가 undefined면 옛 chat-send처럼 인자 10개로 부른다. */
async function turn(character: string, status: string, request?: string | null) {
  const begun = await begin(character);
  const assistant = JSON.stringify({ id: crypto.randomUUID(), segments: [] });
  if (request === undefined)
    await server.query(
      "select public.companion_finish_turn($1, $2, $3::jsonb, '[]'::jsonb, '{}', now(), null, 1, null, $4)",
      [begun.userMessageId, status, assistant, begun.holdId],
    );
  else
    await server.query(
      `select public.companion_finish_turn(p_user_message_id => $1, p_status => $2, p_assistant => $3::jsonb,
         p_moderation => '[]'::jsonb, p_notices => '{}', p_now => now(), p_feedback => null, p_intimacy_delta => 1,
         p_topic_state => null, p_hold_id => $4, p_speech_request => $5)`,
      [begun.userMessageId, status, assistant, begun.holdId, request],
    );
}

const relationship = async (character: string) =>
  (
    await db.admin.query(
      "select intimacy, speech_level, speech_pref from companion.relationships where user_id = $1 and character_id = $2",
      [member, character],
    )
  ).rows[0] as { intimacy: number; speech_level: string; speech_pref: string | null } | undefined;

beforeAll(async () => {
  db = await startTestDatabase();
  server = await db.connect();
  await server.query("set role service_role");
  app = await db.connect();
}, 90_000);
afterAll(async () => {
  await db?.close();
});
beforeEach(async () => {
  await db.admin.query("truncate auth.users cascade");
  await db.admin.query(
    "update companion.settings set testers_only = false, friends_mode = 'on', trial_limit = 100, message_cost = 0, minor_daily_limit_seconds = null",
  );
  await db.admin.query(
    "insert into auth.users (id, email, raw_app_meta_data) values ($1, 'm@libitum.test', '{}')",
    [member],
  );
});

test("SP1. 처음엔 null, 청한 단계를 적고 다음 턴이 돌려주며, 다시 청할 때까지 남는다 — 친밀도 단계는 그대로", async () => {
  expect(await begin("haejun")).toMatchObject({ result: "ok", speechPref: null });
  await db.admin.query("update companion.messages set status = 'complete' where user_id = $1", [
    member,
  ]);
  await db.admin.query(
    "update companion.relationships set intimacy = 30, speech_level = 'casual' where user_id = $1 and character_id = 'haejun'",
    [member],
  );

  await turn("haejun", "complete", "polite");
  expect(await relationship("haejun")).toMatchObject({
    speech_level: "casual",
    speech_pref: "polite",
    intimacy: 31,
  });
  await turn("haejun", "complete", null);
  await turn("haejun", "complete");
  expect(await relationship("haejun")).toMatchObject({ speech_pref: "polite" });
  const next = await begin("haejun");
  expect(next).toMatchObject({ speechLevel: "casual", speechPref: "polite" });

  await db.admin.query("update companion.messages set status = 'complete' where user_id = $1", [
    member,
  ]);
  await turn("haejun", "complete", "casual");
  expect(await relationship("haejun")).toMatchObject({ speech_pref: "casual" });
});

test("SP2. 답이 가지 않은 턴(차단 · 실패)과 모르는 값은 적지 않는다", async () => {
  await turn("seoyeon", "blocked", "polite");
  await turn("seoyeon", "failed", "polite");
  expect(await relationship("seoyeon")).toMatchObject({ speech_pref: null });
  await turn("seoyeon", "complete", "slang");
  await turn("seoyeon", "complete", "formal");
  expect(await relationship("seoyeon")).toMatchObject({ speech_pref: null });
});

test("SP3. 인물마다 따로이고, 대화 비우기가 그 인물의 값만 지운다", async () => {
  await turn("haejun", "complete", "polite");
  await turn("seoyeon", "complete", "casual");
  expect(await relationship("haejun")).toMatchObject({ speech_pref: "polite" });
  expect(await relationship("seoyeon")).toMatchObject({ speech_pref: "casual" });
  expect(await relationship("geonwoo")).toBeUndefined();

  await signIn(app, member);
  expect((await app.query("select public.companion_clear_chat('haejun') as r")).rows[0].r).toEqual({
    status: "cleared",
  });
  expect(await relationship("haejun")).toBeUndefined();
  expect(await relationship("seoyeon")).toMatchObject({ speech_pref: "casual" });
  expect(await begin("haejun")).toMatchObject({ speechLevel: "polite", speechPref: null });
});

test("SP4. 선톡 맥락도 학습자가 고른 단계를 돌려준다", async () => {
  await turn("seoyeon", "complete", "polite");
  const context = (
    await server.query("select public.companion_proactive_context($1, 'seoyeon', 20, now()) as c", [
      member,
    ])
  ).rows[0].c as { speechLevel: string; speechPref: string | null };
  expect(context).toMatchObject({ speechLevel: "polite", speechPref: "polite" });
});

test("SP5. 옛 인자 10개 정의는 남지 않는다(같은 이름 하나)", async () => {
  const rows = (
    await db.admin.query(
      "select pg_get_function_identity_arguments(oid) as args from pg_proc where proname = 'companion_finish_turn'",
    )
  ).rows as { args: string }[];
  expect(rows).toHaveLength(1);
  expect(rows[0]?.args).toContain("p_speech_request text");
});

test("SP6. 다시 적용해도 같다", async () => {
  const { readFileSync } = await import("node:fs");
  const sql = readFileSync(
    new URL("./20270129120000_companion_speech_pref.sql", import.meta.url),
    "utf8",
  );
  await db.admin.query(sql);
  await turn("haejun", "complete", "polite");
  expect(await relationship("haejun")).toMatchObject({ speech_pref: "polite" });
  expect(await begin("haejun")).toMatchObject({ speechPref: "polite" });
});

test("SP7. 도윤 카드에 가게 손님 말투 줄(register)이 없고, 다른 인물은 그대로다(20270129130000)", async () => {
  const rows = (
    await db.admin.query(
      "select id, persona ? 'register' as has from companion.characters where id in ('doyun', 'jaemin', 'mina')",
    )
  ).rows as { id: string; has: boolean }[];
  expect(Object.fromEntries(rows.map((row) => [row.id, row.has]))).toEqual({
    doyun: false,
    jaemin: true,
    mina: true,
  });
});
