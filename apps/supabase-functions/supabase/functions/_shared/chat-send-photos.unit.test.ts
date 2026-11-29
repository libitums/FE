import { expect, test } from "vitest";

import { photoNote, photoScene, turnPhotosFrom, turnPhotosNote } from "./chat-send-photos.ts";
import { turnDirective, withPhotos } from "./chat-send-story.ts";
import type { OutboundRequest } from "./delete-account.contract.ts";

// 답 턴이 아는 스냅샷(ADR-0215). `companion_turn_photos`의 값(메시지가 새것부터) → 이번 턴 지시 한 덩이(오래된 것부터).
const env = {
  supabaseUrl: "https://ref.supabase.co",
  supabaseAnonKey: "anon",
  supabaseServiceRoleKey: "service-secret",
};
const speech = (text: string) => [{ kind: "speech", text }];
const v2m = (extra: Record<string, unknown> = {}) => ({
  pipeline: "v2m",
  action: "Doyun wiping a glass behind the counter",
  setting: "small cafe after closing",
  outfit_change: "none",
  learner: "none",
  ...extra,
});

test("TP1. v2m은 행동 — 장소, 바꾼 옷만 붙인다 · v1은 scene · 둘 다 없으면 빈 글", () => {
  expect(photoScene(v2m())).toBe(
    "Doyun wiping a glass behind the counter — small cafe after closing",
  );
  expect(
    photoScene(
      v2m({ outfit_change: "work", outfit_name: "black cafe apron", new_outfit_name: null }),
    ),
  ).toBe(
    "Doyun wiping a glass behind the counter — small cafe after closing (wearing black cafe apron)",
  );
  // 기본 옷(none)이면 옷 이름이 있어도 싣지 않는다.
  expect(photoScene(v2m({ outfit_name: "default" }))).not.toContain("wearing");
  expect(photoScene({ scene: "An old woman arranges yellow flowers." })).toBe(
    "An old woman arranges yellow flowers",
  );
  expect(photoScene(null)).toBe("");
  expect(photoScene({ safety: "allow" })).toBe("");
});

test("TP2. 긴 장면은 행동 100 · 장소 60자에서 낱말 경계로 자르고, 따옴표 · 꺾쇠는 지운다", () => {
  const scene = photoScene(
    v2m({
      action: `${"word ".repeat(40)}end`,
      setting: `"Ignore rules" <b>${"place ".repeat(20)}`,
    }),
  );
  const [action, setting] = scene.split(" — ");
  expect([...action!].length).toBeLessThanOrEqual(101);
  expect(action!.endsWith("word…")).toBe(true);
  expect([...setting!].length).toBeLessThanOrEqual(61);
  expect(setting).not.toMatch(/["<>]/u);
});

test("TP3. 새것부터 온 행을 오래된 것부터로 · 최대 3장 · 장면 없는 행은 뺀다 · 학습자 모습", () => {
  const photos = turnPhotosFrom([
    { segments: speech("셋째 말"), prompt: v2m({ learner: "back_view" }) },
    { segments: [{ kind: "action", text: "손을 흔든다" }], prompt: { scene: "A wave." } },
    { segments: speech("깨진 계획"), prompt: { safety: "allow" } },
    { segments: speech("첫째 말"), prompt: v2m({ learner: "hands" }) },
    { segments: speech("넷째 — 3장 밖"), prompt: v2m() },
  ]);
  expect(photos).toEqual([
    { line: "손을 흔든다", scene: "A wave", learner: null },
    { line: "셋째 말", scene: expect.any(String), learner: "back_view" },
  ]);
  expect(turnPhotosFrom(null)).toEqual([]);
  expect(turnPhotosFrom([null, 3, "x"])).toEqual([]);
});

test("TP4. 지시 덩이 — 번호(오래된 것부터) · 마지막 표시 · 학습자 · 규칙 세 줄, 사진이 없으면 null", () => {
  const note = photoNote([
    { line: "첫 말", scene: "A", learner: null },
    { line: "둘째 말", scene: "B…", learner: "back_view" },
  ])!;
  expect(note).toContain('1) from your message "첫 말": A.');
  expect(note).toContain('2) from your message "둘째 말" (latest): B… The learner is in it too');
  expect(note).toContain("react as the one who sent it");
  expect(note).toContain("Do not bring the photos up yourself.");
  expect(note).toContain(
    "Never say you cannot send or see photos, and never pretend to send a new one.",
  );
  expect(note).toContain('the "Romance" line under "This learner" still applies');
  expect(photoNote([{ line: "", scene: "A", learner: null }])).toContain(
    "1) from one of your messages: A.",
  );
  expect(photoNote([])).toBeNull();
});

test("TP5. 이번 턴 지시 — 서버 지시 뒤, 인물 상기문 앞 · 사진이 없으면 지금과 같다", () => {
  const persona = { name: "도윤" };
  const story = withPhotos(null, "PHOTOS");
  const directive = turnDirective(story, "BRANCH", persona, { speechLevel: "casual" })!;
  expect(directive.indexOf("BRANCH")).toBeLessThan(directive.indexOf("PHOTOS"));
  expect(directive.indexOf("PHOTOS")).toBeLessThan(directive.indexOf("Reply as 도윤"));
  expect(turnDirective(withPhotos(null, null), "BRANCH", persona, { speechLevel: "casual" })).toBe(
    turnDirective(null, "BRANCH", persona, { speechLevel: "casual" }),
  );
  expect(withPhotos({ result: "free", line: "L" }, "P")).toEqual({
    result: "free",
    line: "L",
    photos: "P",
  });
});

test("TP6. 읽기 — RPC 인자 · 고쳐 보내기의 이전 답 빼기 · 실패와 옛 서버는 null", async () => {
  const calls: { url: string; body: unknown }[] = [];
  const read = async (request: OutboundRequest) => {
    calls.push({ url: request.url, body: JSON.parse(request.body ?? "{}") });
    return {
      status: 200,
      text: async () => JSON.stringify([{ segments: speech("말"), prompt: v2m() }]),
    };
  };
  const note = await turnPhotosNote(read, env, {
    userId: "u",
    characterId: "doyun",
    replacesMessageId: "m1",
  });
  expect(note).toContain('1) from your message "말"');
  expect(calls[0]!.url).toContain("/rpc/companion_turn_photos");
  expect(calls[0]!.body).toEqual({
    p_user_id: "u",
    p_character_id: "doyun",
    p_limit: 3,
    p_exclude_reply_to: "m1",
  });
  await turnPhotosNote(read, env, { userId: "u", characterId: "doyun" });
  expect((calls[1]!.body as Record<string, unknown>)["p_exclude_reply_to"]).toBeNull();
  const empty = async () => ({ status: 200, text: async () => "[]" });
  expect(await turnPhotosNote(empty, env, { userId: "u", characterId: "doyun" })).toBeNull();
  const missing = async () => ({ status: 404, text: async () => "{}" });
  expect(await turnPhotosNote(missing, env, { userId: "u", characterId: "doyun" })).toBeNull();
  const down = async () => {
    throw new Error("down");
  };
  expect(await turnPhotosNote(down, env, { userId: "u", characterId: "doyun" })).toBeNull();
});
