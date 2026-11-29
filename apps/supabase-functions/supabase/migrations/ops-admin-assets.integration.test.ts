import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { startTestDatabase } from "./postgres.test-support";

// 운영 도구 에셋 조회(20270128, ops-dashboard docs/admin-contract.md §H-A). 글은 모두 지어낸 것입니다.
const real = "00000000-0000-4000-8000-0000000000a1";
const tester = "00000000-0000-4000-8000-0000000000a2";
const missing = "00000000-0000-4000-8000-0000000000a9";
const ACTOR = "komet";

type Db = Awaited<ReturnType<typeof startTestDatabase>>;
type Client = Awaited<ReturnType<Db["connect"]>>;
type Json = Record<string, any>;

async function named(client: Client, fn: string, args: Record<string, unknown>): Promise<Json> {
  const keys = Object.keys(args);
  const params = keys.map((k, i) => `${k} => $${i + 1}`).join(", ");
  const result = await client.query(
    `select public.${fn}(${params}) as r`,
    keys.map((k) => args[k]),
  );
  return result.rows[0].r as Json;
}

const media = (args: Record<string, unknown>) =>
  named(serverRef.c, "ops_media_feed", { p_actor: ACTOR, ...args });
const stories = (args: Record<string, unknown>) =>
  named(serverRef.c, "ops_story_feed", { p_actor: ACTOR, ...args });
const serverRef: { c: Client } = { c: undefined as unknown as Client };

// 같은 시각에 여러 줄 — 키셋이 id로 갈라야 합니다.
const TIE = "2026-11-28T03:00:00.123456+00:00";

type Seeded = { snapshots: string[]; voice: string; failed: string; pending: string };

async function seed(db: Db): Promise<Seeded> {
  await db.admin.query("truncate auth.users cascade");
  await db.admin.query("truncate ops.audit_log");
  await db.admin.query("truncate companion.stories cascade");
  await db.admin.query("delete from companion.story_pool where id like 'oa-%'");
  await db.admin.query("delete from companion.story_drafts where topic = 'oa'");
  await db.admin.query(
    `insert into auth.users (id, email, raw_app_meta_data) values
       ($1, 'real@example.com', '{}'), ($2, 'tester@example.com', '{"duru_tester":"true"}')`,
    [real, tester],
  );
  await db.admin.query(
    "insert into public.learner_profiles (user_id, name, country_code) values ($1, 'Ana', 'ID')",
    [real],
  );
  const row = async (sql: string, args: unknown[]) =>
    (await db.admin.query(sql, args)).rows[0].id as string;
  const addMedia = (
    user: string,
    kind: string,
    status: string,
    character: string,
    at: string,
    extra: { failure?: string; text?: string } = {},
  ) =>
    row(
      `insert into companion.media (user_id, character_id, message_id, kind, status, charge, cost, storage_path, text,
         source, aspect, prompt, verdict, meta, failure, error, hold_id, created_at, finished_at)
       values ($1, $2, gen_random_uuid(), $3, $4, $5, 3, case when $4 = 'complete' then 'secret/storage.webp' end, $6,
         '[{"kind":"speech","text":"안녕"}]', case when $3 = 'snapshot' then '3:2' end, '{"secret":"prompt-text"}',
         '{"ok":true}', '{"engine":"gpt-image","model":"gpt-image-2","quality":"medium","promptHash":"hidden-hash"}',
         $7::text, case when $7::text is not null then 'detail' end, gen_random_uuid(), $8::timestamptz,
         case when $4 <> 'pending' then $8::timestamptz + interval '20 seconds' end)
       returning id`,
      [
        user,
        character,
        kind,
        status,
        kind === "voice" ? "voice" : "photo",
        extra.text ?? null,
        extra.failure ?? null,
        at,
      ],
    );
  // 완료 스냅샷 셋은 같은 시각(TIE), 하나는 시험 계정 · 덕수.
  const snapshots = [
    await addMedia(real, "snapshot", "complete", "geonwoo", TIE),
    await addMedia(real, "snapshot", "complete", "geonwoo", TIE),
    await addMedia(tester, "snapshot", "complete", "duksu", TIE),
  ];
  const failed = await addMedia(real, "snapshot", "failed", "geonwoo", "2026-11-28T02:00:00Z", {
    failure: "engine_refused",
  });
  await addMedia(real, "snapshot", "blocked", "geonwoo", "2026-11-28T01:00:00Z", {
    failure: "check_failed",
  });
  const pending = await addMedia(tester, "snapshot", "pending", "geonwoo", "2026-11-28T04:00:00Z");
  const voice = await addMedia(real, "voice", "complete", "geonwoo", "2026-11-27T10:00:00Z", {
    text: "오늘 뭐 했어요?",
  });
  return { snapshots, voice, failed, pending };
}

describe("ops admin assets", () => {
  let db: Db;
  let s: Seeded;

  beforeAll(async () => {
    db = await startTestDatabase();
    serverRef.c = await db.connect();
    await serverRef.c.query("set role service_role");
  }, 90_000);
  afterAll(async () => {
    await db?.close();
  });
  beforeEach(async () => {
    s = await seed(db);
  });

  test("OA-1 스냅샷 · 음성 — 칸 · 기본 상태 complete · 파일 경로 · 프롬프트는 내보내지 않음", async () => {
    const r = await media({ p_kind: "snapshot" });
    expect(Object.keys(r).sort()).toEqual(["hasMore", "items", "next"]);
    expect(r.hasMore).toBe(false);
    expect(r.next).toBeNull();
    expect(r.items).toHaveLength(3);
    expect(new Set(r.items.map((x: Json) => x.id))).toEqual(new Set(s.snapshots));
    const ana = r.items.find((x: Json) => x.user.id === real);
    expect(Object.keys(ana).sort()).toEqual(
      [
        "aspect",
        "characterId",
        "charge",
        "cost",
        "createdAt",
        "engine",
        "error",
        "failure",
        "finishedAt",
        "id",
        "kind",
        "model",
        "quality",
        "source",
        "status",
        "text",
        "user",
        "verdict",
      ].sort(),
    );
    expect(ana).toMatchObject({
      kind: "snapshot",
      status: "complete",
      characterId: "geonwoo",
      charge: "photo",
      cost: 3,
      aspect: "3:2",
      engine: "gpt-image",
      model: "gpt-image-2",
      quality: "medium",
      verdict: { ok: true },
      source: [{ kind: "speech", text: "안녕" }],
      user: { id: real, email: "real@example.com", name: "Ana", tester: false },
    });
    const text = JSON.stringify(r);
    for (const hidden of ["secret/storage.webp", "prompt-text", "hidden-hash", "hold"])
      expect(text).not.toContain(hidden);
    const t = r.items.find((x: Json) => x.user.id === tester);
    expect(t.user).toEqual({ id: tester, email: "tester@example.com", name: null, tester: true });

    const voice = await media({ p_kind: "voice" });
    expect(voice.items.map((x: Json) => [x.id, x.text, x.charge])).toEqual([
      [s.voice, "오늘 뭐 했어요?", "voice"],
    ]);
  });

  test("OA-2 스냅샷 거르기 — 상태 · 캐릭터 · 사용자 · 시험 계정 · 기간", async () => {
    const ids = async (extra: Record<string, unknown>) =>
      (await media({ p_kind: "snapshot", ...extra })).items.map((x: Json) => x.id);
    const problem = await media({ p_kind: "snapshot", p_status: "problem" });
    expect(problem.items.map((x: Json) => [x.status, x.failure, x.error])).toEqual([
      ["failed", "engine_refused", "detail"],
      ["blocked", "check_failed", "detail"],
    ]);
    expect(await ids({ p_status: "pending" })).toEqual([s.pending]);
    expect(await ids({ p_status: "all" })).toHaveLength(6);
    expect((await ids({ p_status: "all" }))[0]).toBe(s.pending); // 최신순
    expect(await ids({ p_character: "duksu" })).toEqual([s.snapshots[2]]);
    expect(await ids({ p_user: tester })).toEqual([s.snapshots[2]]);
    expect(await ids({ p_testers: "only" })).toEqual([s.snapshots[2]]);
    expect(new Set(await ids({ p_testers: "exclude" }))).toEqual(
      new Set([s.snapshots[0], s.snapshots[1]]),
    );
    expect(await ids({ p_testers: "include" })).toHaveLength(3);
    // [from, to): to는 그 시각을 넣지 않습니다.
    expect(await ids({ p_status: "all", p_from: "2026-11-28T02:00:00Z", p_to: TIE })).toEqual([
      s.failed,
    ]);
    expect(await ids({ p_status: "all", p_to: "2026-11-28T02:00:00Z" })).toHaveLength(1);
  });

  test("OA-3 키셋 — 같은 시각의 줄도 빠지거나 겹치지 않는다, next · hasMore", async () => {
    const pages: Json[] = [];
    let next: Json | null = null;
    do {
      const r: Json = await media({
        p_kind: "snapshot",
        p_status: "all",
        p_limit: 2,
        ...(next ? { p_before: next.before, p_before_id: next.beforeId } : {}),
      });
      pages.push(r);
      next = r.next;
    } while (next && pages.length < 10);
    expect(pages.map((r) => [r.items.length, r.hasMore])).toEqual([
      [2, true],
      [2, true],
      [2, false],
    ]);
    // next = 그 쪽 마지막 줄의 시각 · id, 마지막 쪽은 null.
    expect(pages.map((r) => r.next)).toEqual(
      pages.map((r, i) =>
        i < 2 ? { before: r.items[1].createdAt, beforeId: r.items[1].id } : null,
      ),
    );
    const seen: string[] = pages.flatMap((r) => r.items.map((x: Json) => x.id));
    expect(seen).toHaveLength(6);
    expect(new Set(seen).size).toBe(6);
    // 같은 시각 셋은 id 내림차순.
    const tied = seen.filter((id) => s.snapshots.includes(id));
    expect(tied).toEqual([...s.snapshots].sort().reverse());
    // p_before_id 없이 p_before만: 그 시각보다 앞선 것만(같은 시각은 모두 빠짐).
    const before = await media({ p_kind: "snapshot", p_status: "all", p_before: TIE });
    expect(before.items.map((x: Json) => x.id)).toEqual([s.failed, expect.any(String)]);
    // 정확히 limit개만 남았으면 hasMore false.
    const exact = await media({ p_kind: "snapshot", p_limit: 3 });
    expect([exact.items.length, exact.hasMore, exact.next]).toEqual([3, false, null]);
  });

  test("OA-4 잘못된 값 — invalid_* · not_found · actor_required", async () => {
    const bad: [Record<string, unknown>, RegExp][] = [
      [{ p_kind: "photo" }, /invalid_kind/],
      [{ p_kind: null }, /invalid_kind/],
      [{ p_kind: "snapshot", p_status: "failed" }, /invalid_status/],
      [{ p_kind: "snapshot", p_status: null }, /invalid_status/],
      [{ p_kind: "snapshot", p_character: "Geonwoo" }, /invalid_character/],
      [{ p_kind: "snapshot", p_testers: "none" }, /invalid_testers/],
      [{ p_kind: "snapshot", p_testers: null }, /invalid_testers/],
      [{ p_kind: "snapshot", p_from: TIE, p_to: TIE }, /invalid_range/],
      [{ p_kind: "snapshot", p_limit: 0 }, /invalid_limit/],
      [{ p_kind: "snapshot", p_limit: 201 }, /invalid_limit/],
      [{ p_kind: "snapshot", p_before_id: s.voice }, /invalid_before/],
      [{ p_kind: "snapshot", p_user: missing }, /not_found/],
    ];
    for (const [args, error] of bad) await expect(media(args)).rejects.toThrow(error);
    await expect(
      named(serverRef.c, "ops_media_feed", { p_actor: " ", p_kind: "snapshot" }),
    ).rejects.toThrow(/actor_required/);

    const badStory: [Record<string, unknown>, RegExp][] = [
      [{ p_source: "all" }, /invalid_source/],
      [{ p_source: null }, /invalid_source/],
      [{ p_source: "mine", p_kind: "video" }, /invalid_kind/],
      [{ p_source: "mine", p_status: "upheld" }, /invalid_status/],
      [{ p_source: "rejected", p_status: "live" }, /invalid_status/],
      [{ p_source: "friend", p_character: "-x" }, /invalid_character/],
      [{ p_source: "mine", p_testers: "all" }, /invalid_testers/],
      [{ p_source: "rejected", p_from: "2026-11-29T00:00:00Z", p_to: TIE }, /invalid_range/],
      [{ p_source: "mine", p_limit: 500 }, /invalid_limit/],
      [{ p_source: "mine", p_user: missing }, /not_found/],
      // 출처에 뜻이 없는 거르기.
      [{ p_source: "mine", p_character: "geonwoo" }, /invalid_filter/],
      [{ p_source: "rejected", p_kind: "photo" }, /invalid_filter/],
      [{ p_source: "rejected", p_character: "geonwoo" }, /invalid_filter/],
      [{ p_source: "friend", p_kind: "photo" }, /invalid_filter/],
      [{ p_source: "friend", p_status: "live" }, /invalid_filter/],
      [{ p_source: "friend", p_user: real }, /invalid_filter/],
      [{ p_source: "friend", p_testers: "exclude" }, /invalid_filter/],
      [{ p_source: "friend", p_testers: "only" }, /invalid_filter/],
    ];
    for (const [args, error] of badStory) await expect(stories(args)).rejects.toThrow(error);
    // 오류는 기록하지 않습니다.
    expect((await db.admin.query("select count(*)::int n from ops.audit_log")).rows[0].n).toBe(0);
  });

  test("OA-5 내 스토리 — ops_user_stories와 같은 칸 · 계산 + user, 거르기 · 키셋", async () => {
    const story = async (
      user: string,
      kind: string,
      status: string,
      ago: string,
      expiresIn: string,
    ) =>
      (
        await db.admin.query(
          `insert into companion.my_stories (user_id, client_id, kind, status, ko, roman, meaning, lang, background, image_path,
             word, posted_at, expires_at)
           values ($1::uuid, gen_random_uuid(), $2::text, $3, '오늘 떡볶이 먹었어요', '', case when $2 in ('word', 'card') then 'I ate tteokbokki' else '' end, 'en',
             case when $2 = 'text' then 'orange' end,
             case when $2 = 'photo' then $1::uuid::text || '/p.jpg' end,
             case when $2 in ('word', 'card') then '{"episodeId":"e1","ref":"voca:1"}'::jsonb end,
             now() - $4::interval, now() - $4::interval + $5::interval)
           returning id`,
          [user, kind, status, ago, expiresIn],
        )
      ).rows[0].id as string;
    const live = await story(real, "text", "live", "2 hours", "24 hours");
    const expired = await story(real, "word", "live", "30 hours", "24 hours");
    const checking = await story(tester, "photo", "checking", "1 hour", "24 hours");
    await db.admin.query(
      "insert into companion.my_story_seen (story_id, character_id, seen_at) values ($1, 'geonwoo', now()), ($1, 'duksu', now())",
      [live],
    );
    await db.admin.query(
      `insert into companion.my_story_reactions (story_id, user_id, character_id, rank, angle, due_at, status)
       values ($1, $2, 'geonwoo', 1, 'react', now(), 'done'), ($1, $2, 'duksu', 2, 'quiz', now(), 'failed')`,
      [live, real],
    );
    await db.admin.query(
      `insert into companion.my_story_replies (user_id, client_message_id, my_story_id, character_id)
       values ($1, gen_random_uuid(), $2, 'geonwoo')`,
      [real, live],
    );

    const r = await stories({ p_source: "mine" });
    expect(r.items.map((x: Json) => [x.id, x.status])).toEqual([
      [checking, "checking"],
      [live, "live"],
      [expired, "expired"],
    ]);
    const mine = r.items[1];
    // 같은 사용자 한 쪽을 ops_user_stories로 받아 user만 빼면 같은 줄입니다.
    const old = await named(serverRef.c, "ops_user_stories", { p_actor: ACTOR, p_user: real });
    const { user, ...rest } = mine;
    expect(rest).toEqual(old.stories.find((x: Json) => x.id === live));
    expect(user).toEqual({ id: real, email: "real@example.com", name: "Ana", tester: false });
    expect(mine).toMatchObject({ seen: 2, replies: 1, background: "orange", quiz: null });
    expect(r.items[0].imagePath).toBe(`${tester}/p.jpg`);

    const ids = async (extra: Record<string, unknown>) =>
      (await stories({ p_source: "mine", ...extra })).items.map((x: Json) => x.id);
    expect(await ids({ p_status: "live" })).toEqual([live]);
    expect(await ids({ p_status: "expired" })).toEqual([expired]);
    expect(await ids({ p_status: "checking" })).toEqual([checking]);
    expect(await ids({ p_kind: "photo" })).toEqual([checking]);
    expect(await ids({ p_kind: "text" })).toEqual([live]);
    expect(await ids({ p_testers: "exclude" })).toEqual([live, expired]);
    expect(await ids({ p_testers: "only" })).toEqual([checking]);
    expect(await ids({ p_user: real })).toEqual([live, expired]);
    const first = await stories({ p_source: "mine", p_limit: 2 });
    expect(first.hasMore).toBe(true);
    const second = await stories({
      p_source: "mine",
      p_limit: 2,
      p_before: first.next.before,
      p_before_id: first.next.beforeId,
    });
    expect([second.items.map((x: Json) => x.id), second.hasMore, second.next]).toEqual([
      [expired],
      false,
      null,
    ]);
  });

  test("OA-6 거절된 사진 — sexual_minors는 경로가 늘 null, hasPhoto, 상태 거르기", async () => {
    const reject = async (
      user: string,
      category: string,
      path: string | null,
      ago: string,
      review: { requested?: boolean; result?: string } = {},
    ) =>
      (
        await db.admin.query(
          `insert into companion.my_story_rejections (user_id, client_id, category, quarantine_path, created_at, purge_after,
             review_requested_at, review_result, reviewed_at)
           values ($1, gen_random_uuid(), $2, $3, now() - $4::interval, now() + interval '30 days',
             case when $5::boolean then now() end, $6::text, case when $6::text is not null then now() end)
           returning id`,
          [user, category, path, ago, review.requested ?? false, review.result ?? null],
        )
      ).rows[0].id as string;
    const minors = await reject(real, "sexual_minors", `${real}/m.jpg`, "1 minute", {
      requested: true,
    });
    const nudity = await reject(real, "nudity", `${real}/n.jpg`, "2 minutes", {
      requested: true,
      result: "upheld",
    });
    const purged = await reject(tester, "gore", null, "3 minutes", {
      requested: true,
      result: "overturned",
    });
    const minorsPurged = await reject(tester, "sexual_minors", null, "4 minutes");

    const r = await stories({ p_source: "rejected" });
    expect(r.items.map((x: Json) => [x.id, x.category, x.quarantinePath, x.hasPhoto])).toEqual([
      [minors, "sexual_minors", null, true],
      [nudity, "nudity", `${real}/n.jpg`, true],
      [purged, "gore", null, false],
      [minorsPurged, "sexual_minors", null, false],
    ]);
    expect(JSON.stringify(r)).not.toContain("m.jpg");
    expect(Object.keys(r.items[1]).sort()).toEqual(
      [
        "category",
        "createdAt",
        "hasPhoto",
        "id",
        "purgeAfter",
        "quarantinePath",
        "reviewRequestedAt",
        "reviewResult",
        "reviewedAt",
        "user",
      ].sort(),
    );
    expect(r.items[1].user).toEqual({
      id: real,
      email: "real@example.com",
      name: "Ana",
      tester: false,
    });

    const ids = async (extra: Record<string, unknown>) =>
      (await stories({ p_source: "rejected", ...extra })).items.map((x: Json) => x.id);
    expect(await ids({ p_status: "requested" })).toEqual([minors]);
    expect(await ids({ p_status: "upheld" })).toEqual([nudity]);
    expect(await ids({ p_status: "overturned" })).toEqual([purged]);
    expect(await ids({ p_testers: "only" })).toEqual([purged, minorsPurged]);
    expect(await ids({ p_user: real, p_testers: "exclude" })).toEqual([minors, nudity]);
    // 거르기와 상관없이 sexual_minors 경로는 나오지 않습니다.
    for (const extra of [{}, { p_user: real }, { p_status: "requested" }, { p_limit: 1 }])
      expect(JSON.stringify(await stories({ p_source: "rejected", ...extra }))).not.toContain(
        "m.jpg",
      );
  });

  test("OA-7 친구 스토리 — 풀 · 초안 shot · 답장 수, user null, 캐릭터 거르기", async () => {
    await db.admin.query(
      `insert into companion.story_pool (id, character_id, image_path, line_ko, line_roman, meaning, word, replies, active)
       values ('oa-geonwoo-1', 'geonwoo', 'content/images/oa/g1.webp', '오늘 등산 갔어', 'oneul deungsan gasseo',
         '{"en":"Went hiking today","th":"x"}', '{"episodeId":"e1","ref":"voca:2"}', '["좋겠다!","어디로?"]', true),
       ('oa-duksu-1', 'duksu', 'content/images/oa/d1.webp', '라면 먹자', 'ramyeon meokja', '{"en":"Let us eat ramyeon"}', null,
         '["좋아요"]', true)`,
    );
    const draft = (
      await db.admin.query(
        `insert into companion.story_drafts (character_id, publish_on, status, topic, line_ko, line_roman, meaning, replies, shot,
           pool_id)
         values ('geonwoo', '2026-11-28', 'published', 'oa', '오늘 등산 갔어', 'oneul deungsan gasseo', '{"en":"Went hiking today"}',
           '["좋겠다!"]', 'selfie', 'oa-geonwoo-1')
         returning id`,
      )
    ).rows[0].id as string;
    await db.admin.query(
      "update companion.story_pool set draft_id = $1 where id = 'oa-geonwoo-1'",
      [draft],
    );
    const post = async (pool: string, character: string, day: string) =>
      (
        await db.admin.query(
          `insert into companion.stories (pool_id, character_id, day, posted_at, expires_at)
           values ($1, $2, $3::date, $3::date + time '04:00', $3::date + time '04:00' + interval '24 hours') returning id`,
          [pool, character, day],
        )
      ).rows[0].id as string;
    const g = await post("oa-geonwoo-1", "geonwoo", "2026-11-28");
    const d = await post("oa-duksu-1", "duksu", "2026-11-27");
    await db.admin.query(
      `insert into companion.story_replies (user_id, client_message_id, story_id, character_id, free)
       values ($1, gen_random_uuid(), $3, 'geonwoo', true), ($2, gen_random_uuid(), $3, 'geonwoo', true)`,
      [real, tester, g],
    );

    const r = await stories({ p_source: "friend" });
    expect(r.items.map((x: Json) => x.id)).toEqual([g, d]);
    const [first, second] = r.items;
    expect(first).toEqual({
      id: g,
      characterId: "geonwoo",
      day: "2026-11-28",
      postedAt: first.postedAt,
      createdAt: first.postedAt,
      expiresAt: expect.any(String),
      poolId: "oa-geonwoo-1",
      imagePath: "content/images/oa/g1.webp",
      lineKo: "오늘 등산 갔어",
      lineRoman: "oneul deungsan gasseo",
      meaningEn: "Went hiking today",
      word: { episodeId: "e1", ref: "voca:2" },
      replyChips: ["좋겠다!", "어디로?"],
      replyCount: 2,
      draftId: draft,
      shot: "selfie",
      user: null,
    });
    expect([second.replyCount, second.draftId, second.shot, second.word]).toEqual([
      0,
      null,
      null,
      null,
    ]);

    expect(
      (await stories({ p_source: "friend", p_character: "duksu" })).items.map((x: Json) => x.id),
    ).toEqual([d]);
    const page = await stories({ p_source: "friend", p_limit: 1 });
    expect([page.hasMore, page.next.beforeId]).toEqual([true, g]);
    const rest = await stories({
      p_source: "friend",
      p_limit: 1,
      p_before: page.next.before,
      p_before_id: page.next.beforeId,
    });
    expect(rest.items.map((x: Json) => x.id)).toEqual([d]);
  });

  test("OA-8 열람 기록 — 목록 한 번에 한 줄, 받은 거르기 · 대상 사용자", async () => {
    await media({
      p_kind: "voice",
      p_status: "all",
      p_character: "geonwoo",
      p_user: real,
      p_from: "2026-11-01T00:00:00Z",
      p_to: "2026-12-01T00:00:00Z",
      p_before: TIE,
      p_limit: 10,
    });
    await stories({ p_source: "rejected", p_status: "upheld", p_testers: "exclude" });
    await stories({ p_source: "friend" });
    const log = (
      await db.admin.query(
        "select actor, kind, action, target_user, detail, result from ops.audit_log order by id",
      )
    ).rows;
    expect(log).toHaveLength(3);
    expect(log[0]).toMatchObject({
      actor: ACTOR,
      kind: "view",
      action: "media_feed",
      target_user: real,
      result: "ok",
    });
    expect(Object.keys(log[0].detail).sort()).toEqual(
      ["before", "character", "from", "kind", "status", "testers", "to"].sort(),
    );
    expect(log[0].detail).toMatchObject({
      kind: "voice",
      status: "all",
      character: "geonwoo",
      testers: "include",
    });
    expect(log[1]).toMatchObject({
      action: "story_feed",
      target_user: null,
      detail: { source: "rejected", status: "upheld", testers: "exclude" },
    });
    expect(log[2].detail).toEqual({ source: "friend", testers: "include" });
  });

  test("OA-9 권한 — service_role만", async () => {
    const other = await db.connect();
    for (const role of ["authenticated", "anon"]) {
      await other.query(`set role ${role}`);
      await expect(
        named(other, "ops_media_feed", { p_actor: ACTOR, p_kind: "snapshot" }),
      ).rejects.toThrow(/permission denied/);
      await expect(
        named(other, "ops_story_feed", { p_actor: ACTOR, p_source: "mine" }),
      ).rejects.toThrow(/permission denied/);
      await other.query("reset role");
    }
    const grants = (
      await db.admin.query(
        `select p.proname, r.rolname, has_function_privilege(r.rolname, p.oid, 'execute') ok
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         cross join (values ('public'), ('anon'), ('authenticated'), ('service_role')) v(name)
         left join pg_roles r on r.rolname = v.name
         where n.nspname = 'public' and p.proname in ('ops_media_feed', 'ops_story_feed') and r.rolname is not null
         order by 1, 2`,
      )
    ).rows;
    expect(grants.filter((g: Json) => g.ok).map((g: Json) => [g.proname, g.rolname])).toEqual([
      ["ops_media_feed", "service_role"],
      ["ops_story_feed", "service_role"],
    ]);
    const definer = (
      await db.admin.query(
        `select proname, prosecdef, proconfig from pg_proc where proname in ('ops_media_feed', 'ops_story_feed') order by 1`,
      )
    ).rows;
    for (const fn of definer) {
      expect(fn.prosecdef).toBe(true);
      expect(fn.proconfig).toEqual(expect.arrayContaining(['search_path=""']));
    }
    await other.end();
  });

  test("OA-10 다시 적용해도 같은 결과", async () => {
    const { readFile } = await import("node:fs/promises");
    const sql = await readFile(
      new URL("./20270128120000_ops_admin_assets.sql", import.meta.url),
      "utf8",
    );
    await db.admin.query(sql);
    await db.admin.query(sql);
    expect((await media({ p_kind: "snapshot" })).items).toHaveLength(3);
  });
});
