import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { startTestDatabase } from "./postgres.test-support";

// 답 턴이 아는 스냅샷(20270121, ADR-0215): 대화 창(마지막 요약 뒤) 안 캐릭터 메시지의 완성 스냅샷 최근 3장, 메시지가 새것부터.
const tester = "00000000-0000-4000-8000-0000000000e1";
const other = "00000000-0000-4000-8000-0000000000e2";

let db: Awaited<ReturnType<typeof startTestDatabase>>;
let server: Awaited<ReturnType<typeof db.connect>>;
let app: Awaited<ReturnType<typeof db.connect>>;

beforeAll(async () => {
  db = await startTestDatabase();
  server = await db.connect();
  app = await db.connect();
  await server.query("set role service_role");
}, 90_000);
afterAll(async () => {
  await db?.close();
});
beforeEach(async () => {
  await db.admin.query("truncate auth.users cascade");
  await db.admin.query(
    `insert into auth.users (id, email) values ($1, 't@libitum.test'), ($2, 'o@libitum.test')`,
    [tester, other],
  );
});

async function conversation(user: string, character = "doyun") {
  const result = await db.admin.query(
    `insert into companion.conversations (user_id, character_id) values ($1, $2) returning id`,
    [user, character],
  );
  return result.rows[0].id as string;
}
/** 캐릭터(또는 유저) 메시지 하나 — 몇 분 전. */
async function message(
  conv: string,
  user: string,
  text: string,
  minutesAgo: number,
  extra: { role?: string; hidden?: boolean; replyTo?: string | null } = {},
) {
  const role = extra.role ?? "assistant";
  const result = await db.admin.query(
    `insert into companion.messages (conversation_id, user_id, role, status, client_message_id, text, segments, hidden, reply_to, created_at)
     values ($1, $2, $3, 'complete', case when $3 = 'user' then gen_random_uuid() end, case when $3 = 'user' then $4 end,
       case when $3 = 'assistant' then jsonb_build_array(jsonb_build_object('kind', 'speech', 'text', $4::text)) else '[]'::jsonb end,
       $5, $6, now() - make_interval(mins => $7)) returning id`,
    [conv, user, role, text, extra.hidden ?? false, extra.replyTo ?? null, minutesAgo],
  );
  return result.rows[0].id as string;
}
async function snapshot(
  user: string,
  messageId: string,
  action: string,
  status = "complete",
  minutesAgo = 0,
) {
  await db.admin.query(
    `insert into companion.media (user_id, character_id, message_id, kind, status, charge, cost, storage_path, prompt, created_at)
     values ($1, 'doyun', $2, 'snapshot', $3, 'photo', 0, case when $3 = 'complete' then 'x/' || gen_random_uuid() end,
       jsonb_build_object('pipeline', 'v2m', 'action', $4::text, 'setting', 'cafe'), now() - make_interval(mins => $5))`,
    [user, messageId, status, action, minutesAgo],
  );
}
const photos = async (user: string, exclude: string | null = null, character = "doyun") =>
  (
    await server.query("select public.companion_turn_photos($1, $2, 3, $3) as p", [
      user,
      character,
      exclude,
    ])
  ).rows[0].p as { messageId: string; segments: { text: string }[]; prompt: { action: string } }[];

test("TPH1. 완성본만 · 메시지마다 가장 최근 완성본 · 메시지가 새것부터 3장 · 남의 것과 다른 인물은 빼고", async () => {
  const conv = await conversation(tester);
  const ids: string[] = [];
  for (let i = 0; i < 5; i += 1) ids.push(await message(conv, tester, `말 ${i}`, 50 - i * 10));
  await snapshot(tester, ids[0]!, "a0");
  await snapshot(tester, ids[1]!, "a1", "complete", 15);
  // 다시 그리기: 같은 메시지의 옛 완성본 · 새 완성본 · 그 뒤 실패 — 새 완성본이 남는다.
  await snapshot(tester, ids[2]!, "a2 old", "complete", 30);
  await snapshot(tester, ids[2]!, "a2 new", "complete", 20);
  await snapshot(tester, ids[2]!, "a2 failed", "failed", 10);
  await snapshot(tester, ids[3]!, "a3 blocked", "blocked");
  await snapshot(tester, ids[4]!, "a4 pending", "pending");
  // 메시지가 먼저인 것이 아래에 온다 — 사진을 만든 순서가 아니라.
  await snapshot(tester, ids[1]!, "a1 again", "complete", 5);
  const other_conv = await conversation(other);
  await snapshot(other, await message(other_conv, other, "남의 말", 1), "other user");
  const seoyeon = await conversation(tester, "seoyeon");
  await snapshot(tester, await message(seoyeon, tester, "서연 말", 1), "other character");

  const rows = await photos(tester);
  expect(rows.map((row) => row.prompt.action)).toEqual(["a2 new", "a1 again", "a0"]);
  expect(rows[0]!.segments[0]!.text).toBe("말 2");
  expect(await photos(tester, null, "mina")).toEqual([]);
});

test("TPH2. 요약된 메시지 · 숨긴 메시지 · 고쳐 보내는 메시지의 답은 뺀다", async () => {
  const conv = await conversation(tester);
  const old = await message(conv, tester, "요약된 말", 60);
  const hidden = await message(conv, tester, "숨긴 말", 40, { hidden: true });
  const asked = await message(conv, tester, "고칠 유저 말", 30, { role: "user" });
  const reply = await message(conv, tester, "그 답", 29, { replyTo: asked });
  const kept = await message(conv, tester, "남는 말", 50);
  for (const [id, action] of [
    [old, "old"],
    [hidden, "hidden"],
    [reply, "reply"],
    [kept, "kept"],
  ] as const)
    await snapshot(tester, id, action);
  await db.admin.query(
    "update companion.conversations set summarized_until = now() - interval '55 minutes' where id = $1",
    [conv],
  );
  expect((await photos(tester)).map((row) => row.prompt.action)).toEqual(["reply", "kept"]);
  expect((await photos(tester, asked)).map((row) => row.prompt.action)).toEqual(["kept"]);
});

test("TPH3. 서버 키만 부른다", async () => {
  await app.query("set role authenticated");
  await expect(
    app.query("select public.companion_turn_photos($1, 'doyun', 3, null)", [tester]),
  ).rejects.toThrow(/permission denied/);
});
