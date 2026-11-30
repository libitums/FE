import { beforeEach, expect, test } from "vitest";

import type { MediaEnv } from "./companion-media-env.ts";
import { drawStoryImage, type StoryImageJob } from "./companion-story-image.ts";

// 친구 스토리 그림의 고정 대상(ADR-0192 D11 — 서연의 먹물 같은 반려동물 · 장소 · 물건): 그 그림에 보일 때만 기준 그림을 붙인다.
// 인물 컷은 장면 설계가 고르고, 인물 없는 컷은 고르기 한 번이 고른다. 대상이 없는 인물 · 보이지 않는 컷은 호출도 글도 전과 같다.
const SUPA = "https://ref.supabase.co";
const REFS = `${SUPA}/storage/v1/object/companion-refs/`;
const env: MediaEnv = {
  supabaseUrl: SUPA,
  supabaseAnonKey: "anon",
  supabaseServiceRoleKey: "service-secret",
  anthropicKey: "sk-ant-test",
  snapshotModel: "claude-haiku-5-5",
  snapshotCheck: false,
  snapshotPartialImages: 0,
  snapshotRefs: "all",
  snapshotComplexity: null,
  snapshotPipeline: "v2m",
  openaiKey: "sk-openai-test",
  elevenKey: null,
};
const WEBP = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4]);
const B64 = btoa(String.fromCharCode(...WEBP));
const plain = {
  version: 1,
  pipeline: "v2m",
  slug: "seoyeon",
  figureKeep: false,
  outfits: [
    { id: 1, name: "work", description: "a black tee and an apron", default: true, image: true },
  ],
  refs: { neutral: { default: { file: "neutral.png", roles: ["sheet"], merged: true } } },
};
const withCat = {
  ...plain,
  subjects: [
    {
      id: "meokmul",
      name: "먹물",
      kind: "pet",
      description:
        '먹물 (Meokmul, "ink"), Seoyeon\'s cat: solid black with no white anywhere, big round amber eyes',
      aliases: ["먹물", "고양이"],
      files: [{ file: "subject_meokmul.png", view: "sheet", caption: "the cat from four angles" }],
    },
    {
      id: "studio",
      name: "작업실",
      kind: "place",
      description: "her small tattoo studio in Seongsu: white walls, a black work chair",
      aliases: ["작업실"],
      files: [{ file: "subject_studio--desk.png", view: "desk", caption: "the desk corner" }],
    },
  ],
};
const job = (extra: Partial<StoryImageJob> = {}): StoryImageJob => ({
  id: "11111111-1111-4111-8111-111111111111",
  characterId: "seoyeon",
  characterName: "서연",
  look: "short black hair",
  refSlug: "seoyeon",
  ko: "먹물이 또 도안 위에 앉았어요. 안 비켜요. ㅋㅋ",
  meaning: "Meokmul is sitting on my sketches again. She won't move. lol",
  shot: "scene",
  scene: "A black cat sitting on tattoo sketches spread over a desk, seen from above.",
  persona: { name: "서연" },
  topic: "먹물",
  replies: ["귀여워요!"],
  wordKo: null,
  tries: 1,
  recent: [],
  engine: "gpt-image-2.6-flare",
  quality: "medium",
  ...extra,
});
const planInput = {
  action: "holding the cat up to the camera",
  setting: "her room at night",
  lighting: "a warm desk lamp",
  shot: "medium",
  angle: "selfie",
  expression: "smile",
  outfit_change: "none",
  outfit_id: 1,
  new_outfit: null,
  new_outfit_name: null,
  learner: "none",
  aspect: "3:2",
  background_text: null,
  safety: "allow",
  reason: "",
};

type Call = { url: string; body: unknown; images: number };
let calls: Call[];
let bundle: unknown;
let pick: unknown;
let plan: Record<string, unknown>;
let check: Record<string, unknown>;
let scenery: Record<string, unknown>;
let brokenRefs: string[];

const json = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  let body: unknown = null;
  let images = 0;
  if (typeof init?.body === "string") body = JSON.parse(init.body);
  else if (init?.body instanceof FormData) {
    images = init.body.getAll("image[]").length;
    body = Object.fromEntries(
      [...init.body.entries()].map(([k, v]) => [k, typeof v === "string" ? v : "(file)"]),
    );
  }
  calls.push({ url, body, images });
  if (url === `${REFS}v2/seoyeon/manifest.json`)
    return bundle === null ? json(404) : bundle === "error" ? json(503) : json(200, bundle);
  if (url.startsWith(REFS))
    return brokenRefs.some((name) => url.endsWith(name))
      ? json(500)
      : new Response(new Blob([WEBP as BlobPart]), { status: 200 });
  if (url === "https://api.anthropic.com/v1/messages") {
    const name = (body as { tool_choice: { name: string } }).tool_choice.name;
    const input =
      name === "story_subjects"
        ? pick
        : name === "snapshot_plan"
          ? plan
          : name === "snapshot_check"
            ? check
            : scenery;
    if (input === "error") return json(500);
    return json(200, {
      id: "msg_1",
      type: "message",
      role: "assistant",
      model: "claude-haiku-5-5",
      content: [{ type: "tool_use", id: "tu_1", name, input }],
      stop_reason: "tool_use",
      stop_sequence: null,
      usage: { input_tokens: 100, output_tokens: 20 },
    });
  }
  if (url.startsWith("https://api.openai.com/v1/images/"))
    return json(200, { data: [{ b64_json: B64 }], usage: { total_tokens: 9 } });
  return json(404, { url });
}) as typeof fetch;

const draw = (input: StoryImageJob) =>
  drawStoryImage(
    {
      fetch: fakeFetch,
      nowMs: () => Date.parse("2026-11-30T00:00:00Z"),
      upload: async () => "content/images/friend-stories/seoyeon/x.webp",
    },
    env,
    input,
  );
const to = (prefix: string) => calls.filter((call) => call.url.startsWith(prefix));
const tools = () =>
  to("https://api.anthropic.com/").map(
    (call) => (call.body as { tool_choice: { name: string } }).tool_choice.name,
  );
const refsRead = () =>
  to(REFS)
    .map((call) => call.url.slice(REFS.length))
    .filter((name) => !name.endsWith("manifest.json"));
/** 검사 호출의 system · 그림 수 · 글. */
const checked = () => {
  const call = to("https://api.anthropic.com/").at(-1)!.body as {
    system: string;
    messages: { content: { type: string; text?: string }[] }[];
  };
  const content = call.messages[0]!.content;
  return {
    system: call.system,
    images: content.filter((block) => block.type === "image").length,
    text: content.find((block) => block.type === "text")!.text!,
  };
};

beforeEach(() => {
  calls = [];
  bundle = withCat;
  pick = { reason: "the cat is on the sketches", subjects: [{ id: "meokmul", view: null }] };
  plan = planInput;
  check = {
    reasons: "",
    safe: true,
    identity: 5,
    garbled_text: false,
    learner_face: false,
    learner_matches: true,
  };
  scenery = {
    reasons: "",
    safe: true,
    face: false,
    person: false,
    text_or_logo: false,
    matches: true,
  };
  brokenRefs = [];
});

test("인물 없는 컷: 고정 대상이 그림에 보이면 그 기준 그림을 붙여 편집으로 그리고, 검사에도 함께 보인다", async () => {
  scenery = { ...scenery, subject_matches: true };
  const result = await draw(job());
  expect(result.ok).toBe(true);
  expect(tools()).toEqual(["story_subjects", "story_picture_check"]);
  // 고르기 입력 — 대상 목록(부르는 말은 단서) · 그림 주문 · 한 줄. 화면에 보일 때만 고르게 한다.
  const picking = to("https://api.anthropic.com/")[0]!.body as {
    system: string;
    messages: { content: string }[];
  };
  expect(picking.system).toContain("Pick only the fixed subjects actually visible in this picture");
  expect(picking.messages[0]!.content).toContain("- id meokmul (pet; called 먹물, 고양이):");
  expect(picking.messages[0]!.content).toContain(
    "- id studio (place; called 작업실; views: desk):",
  );
  expect(picking.messages[0]!.content).toContain(
    "<brief>\nA black cat sitting on tattoo sketches spread over a desk, seen from above.\n</brief>",
  );
  // 인물 그림은 받지 않는다 — 대상 그림만.
  expect(refsRead()).toEqual(["v2/seoyeon/subject_meokmul.png"]);
  expect(to("https://api.openai.com/v1/images/generations")).toEqual([]);
  const edit = to("https://api.openai.com/v1/images/edits")[0]!;
  expect(edit.images).toBe(1);
  const prompt = (edit.body as Record<string, string>)["prompt"]!;
  expect(prompt).toContain("A black cat sitting on tattoo sketches spread over a desk");
  expect(prompt).toContain("Never a visible face");
  expect(prompt).toContain(
    'Image 1 is a reference sheet of 먹물 (Meokmul, "ink"), Seoyeon\'s cat from several angles: draw that same animal once',
  );
  const seen = checked();
  expect(seen.images).toBe(2);
  expect(seen.system).toContain("references of fixed subjects");
  expect(seen.text).toContain(
    "Image 1: the story picture. Image 2: fixed subject reference (pet, meokmul).\nBrief:",
  );
  expect(result.meta).toMatchObject({
    pipeline: "story-scenery",
    subjects: ["meokmul"],
    verdict: { pass: true, subject_matches: true },
  });
});

test("인물 없는 컷: 대상이 보이지 않으면(고르기가 비움) 전과 같이 기준 그림 없이 생성 — 말에만 나온 것은 기록만", async () => {
  pick = { reason: "only talked about; the picture is a cup of coffee", subjects: [] };
  const result = await draw(job({ scene: "An iced americano on a cafe table by the window." }));
  expect(result.ok).toBe(true);
  expect(refsRead()).toEqual([]);
  expect(to("https://api.openai.com/v1/images/edits")).toEqual([]);
  const prompt = (
    to("https://api.openai.com/v1/images/generations")[0]!.body as Record<string, string>
  )["prompt"]!;
  expect(prompt).not.toContain("reference sheet");
  expect(checked()).toMatchObject({ images: 1, text: expect.stringMatching(/^Brief: /) });
  expect(checked().system).not.toContain("fixed subjects");
  expect(result.meta["subjects"]).toBeUndefined();
  // 한 줄에 「먹물」이 있는데 고르지 않았다 — 놓친 비율을 재려고 남긴다.
  expect(result.meta["subjectsMentioned"]).toEqual(["meokmul"]);
});

test("인물 없는 컷: 대상이 없는 인물 · 묶음이 없는 인물은 고르기를 부르지 않는다(전과 같다)", async () => {
  bundle = plain;
  expect((await draw(job())).ok).toBe(true);
  expect(tools()).toEqual(["story_picture_check"]);
  expect(to("https://api.openai.com/v1/images/generations")).toHaveLength(1);
  for (const missing of [null, { version: 9 }]) {
    calls = [];
    bundle = missing;
    expect((await draw(job())).ok).toBe(true);
    expect(tools()).toEqual(["story_picture_check"]);
  }
  // 묶음 이름이 없는 인물은 묶음을 읽지도 않는다.
  calls = [];
  expect((await draw(job({ refSlug: null }))).ok).toBe(true);
  expect(to(REFS)).toEqual([]);
});

test("인물 없는 컷: 고르기 · 묶음 읽기가 실패하면 대상 없이 그리지 않고 다음 회차로 미룬다", async () => {
  for (const broken of ["error", { reason: "no list" }, null]) {
    calls = [];
    pick = broken;
    const result = await draw(job());
    expect(result).toMatchObject({ ok: false, retry: true });
    expect(result.ok === false && result.error).toMatch(/^subjects: /);
    expect(to("https://api.openai.com/")).toEqual([]);
  }
  calls = [];
  bundle = "error";
  const result = await draw(job());
  expect(result).toMatchObject({ ok: false, retry: true });
  expect(result.ok === false && result.error).toMatch(/^bundle: /);
  expect(to("https://api.openai.com/")).toEqual([]);
});

test("인물 없는 컷: 묶음에 없는 대상은 버리고, 대상 그림을 못 받으면 빼고 그린다", async () => {
  pick = { reason: "", subjects: [{ id: "bori", view: null }] };
  expect((await draw(job())).ok).toBe(true);
  expect(refsRead()).toEqual([]);
  expect(to("https://api.openai.com/v1/images/generations")).toHaveLength(1);

  calls = [];
  pick = { reason: "", subjects: [{ id: "meokmul", view: null }] };
  brokenRefs = ["subject_meokmul.png"];
  const result = await draw(job());
  expect(result.ok).toBe(true);
  expect(to("https://api.openai.com/v1/images/edits")).toEqual([]);
  expect(to("https://api.openai.com/v1/images/generations")).toHaveLength(1);
  expect(result.meta).toMatchObject({
    subjects: [],
    subjectsMissing: [{ id: "meokmul", error: expect.stringContaining("500") }],
  });
});

test("인물 컷: 장면 설계가 고른 대상만 인물 그림 뒤에 붙인다 — 장소 먼저, 동물 다음", async () => {
  plan = {
    ...planInput,
    subjects: [
      { id: "meokmul", view: null },
      { id: "studio", view: "desk" },
    ],
  };
  check = { ...check, subject_matches: false };
  const result = await draw(job({ shot: "selfie", scene: "Holding the cat up in her studio." }));
  expect(result.ok).toBe(true);
  expect(tools()).toEqual(["snapshot_plan", "snapshot_check"]);
  // 장면 설계 입력에 대상 목록이 들어간다 — 고르는 규칙은 스냅샷의 PLAN_SYSTEM 그대로.
  const planning = to("https://api.anthropic.com/")[0]!.body as {
    system: string;
    messages: { content: string }[];
  };
  expect(planning.system).toContain("pick only those actually visible in this picture");
  expect(planning.messages[0]!.content).toContain("Fixed subjects of 서연");
  expect(refsRead()).toEqual([
    "v2/seoyeon/neutral.png",
    "v2/seoyeon/subject_studio--desk.png",
    "v2/seoyeon/subject_meokmul.png",
  ]);
  const edit = to("https://api.openai.com/v1/images/edits")[0]!;
  expect(edit.images).toBe(3);
  const prompt = (edit.body as Record<string, string>)["prompt"]!;
  expect(prompt).toContain("Image 2 shows the place of this scene (the desk corner)");
  expect(prompt).toContain("Image 3 is a reference sheet of 먹물");
  expect(prompt).toContain("Vertical 2:3 portrait framing");
  const seen = checked();
  expect(seen.images).toBe(4);
  expect(seen.system).toContain("references of fixed subjects");
  expect(seen.text).toBe(
    "Image 1: face reference. Image 2: snapshot. Image 3: fixed subject reference (place, studio). " +
      "Image 4: fixed subject reference (pet, meokmul). Planned learner: none. Give the verdict.",
  );
  // 대상 판정은 기록만 한다 — 다르다고 해도 경고 · 다시 그리기를 만들지 않는다(사람이 최종 승인에서 본다).
  expect(result.meta).toMatchObject({
    pipeline: "story-v2m",
    subjects: ["studio", "meokmul"],
    plan: {
      subjects: [
        { id: "studio", file: "subject_studio--desk.png" },
        { id: "meokmul", file: "subject_meokmul.png" },
      ],
    },
    verdict: { subject_matches: false },
  });
  expect(result.meta["warnings"]).toBeUndefined();
});

test("인물 컷: 계획이 대상을 비우면 인물 그림 한 장만 — 글도 검사도 전과 같다", async () => {
  const result = await draw(
    job({ shot: "other", scene: "Walking past a flower shop.", ko: "꽃집 앞이에요." }),
  );
  expect(result.ok).toBe(true);
  expect(refsRead()).toEqual(["v2/seoyeon/neutral.png"]);
  const edit = to("https://api.openai.com/v1/images/edits")[0]!;
  expect(edit.images).toBe(1);
  expect((edit.body as Record<string, string>)["prompt"]).not.toContain("reference sheet of");
  expect(checked()).toMatchObject({
    images: 2,
    text: "Image 1: face reference. Image 2: snapshot. Planned learner: none. Give the verdict.",
  });
  expect(checked().system).not.toContain("references of fixed subjects");
  expect(result.meta["subjects"]).toBeUndefined();
  expect(result.meta["subjectsMentioned"]).toBeUndefined();
  // 대상 그림만 못 받으면 빼고 그린다 — 인물 그림을 못 받으면 다음 회차로.
  calls = [];
  plan = { ...planInput, subjects: [{ id: "meokmul", view: null }] };
  brokenRefs = ["subject_meokmul.png"];
  const partial = await draw(job({ shot: "selfie" }));
  expect(partial.ok).toBe(true);
  expect(to("https://api.openai.com/v1/images/edits")[0]!.images).toBe(1);
  expect(partial.meta).toMatchObject({ subjects: [], subjectsMissing: [{ id: "meokmul" }] });
  calls = [];
  brokenRefs = ["neutral.png"];
  const stopped = await draw(job({ shot: "selfie" }));
  expect(stopped).toMatchObject({ ok: false, retry: true });
  expect(stopped.ok === false && stopped.error).toMatch(/^ref: /);
});
