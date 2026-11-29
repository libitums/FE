// 스냅샷 답장 세트(ADR-0215, `companion-eval-sets-photos.ts`)의 대화 · 그림 — 운영 `companion.media.prompt` 모양(v2m · v1)의 계획과 그 메시지 말.

import type { EvalCase } from "./companion-eval-schema.ts";

export type Photo = NonNullable<EvalCase["photos"]>[number];
export type Turn = { role: "user" | "assistant"; text: string };

/** v2m 계획(필요한 칸만 — 나머지는 운영처럼 무난한 값). */
const v2 = (
  line: string,
  action: string,
  setting: string,
  extra: Record<string, unknown> = {},
): Photo => ({
  line,
  prompt: {
    pipeline: "v2m",
    action,
    setting,
    lighting: "soft natural light",
    shot: "medium",
    angle: "eye_level",
    expression: "smile",
    outfit_change: "none",
    learner: "none",
    safety: "allow",
    ...extra,
  },
});
const v1 = (line: string, scene: string): Photo => ({
  line,
  prompt: { scene, aspect: "3:2", background_text: null, safety: "allow" },
});
export const said = (...turns: [string, string][]): Turn[] =>
  turns.flatMap(([user, assistant]) => [
    { role: "user" as const, text: user },
    { role: "assistant" as const, text: assistant },
  ]);

export const cafeLine = "나 지금 카페 마감 중이야 ㅋㅋ 컵 닦고 있어";
export const cafePhoto = v2(
  cafeLine,
  "Doyun wiping a glass behind the cafe counter, grinning at the camera",
  "small neighborhood cafe after closing, chairs stacked on tables",
  { outfit_change: "work", outfit_name: "black cafe apron over a white tee" },
);
export const cafeHistory = said(["뭐 해?", cafeLine]);

export const catLine = "작업 끝! 먹물이가 또 도안 위에 누웠어 ㅋㅋ";
export const catPhoto = v2(
  catLine,
  "Seoyeon laughing at her black cat stretched out across tattoo sketches on her desk",
  "her small studio at night, desk lamp on",
);

export const climbLine = "클라이밍 다녀왔어요. 오늘은 꽤 높이 올라갔어요.";
export const climbPhoto = v2(
  climbLine,
  "Jaemin hanging from a colorful bouldering wall, looking back over his shoulder",
  "indoor bouldering gym in the evening",
  { outfit_change: "activity", outfit_name: "grey climbing tee and chalk bag", angle: "low" },
);

export const minaLines = [
  "광장시장 왔어! 빈대떡 진짜 크다 ㅋㅋ",
  "지금 한강이야. 바람 시원해~",
  "게스트하우스 들어왔어. 발 아파서 누워 있어 ㅋㅋ",
] as const;
export const minaPhotos = [
  v2(
    minaLines[0],
    "Mina holding up a huge mung bean pancake at a market stall, eyes wide",
    "busy Gwangjang Market food alley in the afternoon",
  ),
  v2(
    minaLines[1],
    "Mina sitting on the grass by the river, hair blowing in the wind",
    "Han River park at sunset",
  ),
  v2(
    minaLines[2],
    "Mina lying on a bunk bed with her feet up, holding her phone",
    "guesthouse dorm room at night",
    { outfit_change: "home", new_outfit_name: "loose grey hoodie and shorts" },
  ),
];

export const homeLine = "오늘 하루 종일 집에서 게임만 했어 ㅋㅋ";
export const mismatchPhoto = v2(
  homeLine,
  "Daeun sipping iced coffee by a big cafe window, phone in hand",
  "bright cafe in Sinchon in the afternoon",
);

export const togetherLine = "같이 빙수 먹으니까 더 맛있다 ㅋㅋ";
export const togetherPhoto = v2(
  togetherLine,
  "Daeun laughing across a table with a big strawberry bingsu, spoon raised",
  "dessert cafe in the afternoon",
  { learner: "back_view", shot: "over_shoulder" },
);

export const ballLine = "농구 이겼다! 내가 마지막 골 넣음 ㅋㅋ";
export const ballPhoto = v2(
  ballLine,
  "Geonwoo jokingly flexing with a basketball under his arm, sweaty and grinning",
  "outdoor campus basketball court at dusk",
  { outfit_change: "activity", outfit_name: "sleeveless jersey and shorts" },
);

export const flowerLine = "오늘은 가게 앞에 국화를 들여놨어요.";
export const flowerPhoto = v1(
  flowerLine,
  "An elderly Korean woman with a short silver bob and a dark apron arranges pots of yellow chrysanthemums at the front of a small hanok guesthouse in Ikseon-dong, morning light on the tiled roof, gentle smile, medium shot.",
);

export const boardLine = "오늘의 낱말은 「사과」예요! 칠판에 크게 썼어요.";
export const boardPhoto = v2(
  boardLine,
  "Duksu-ssaem pointing with chalk at a big word on a portable blackboard, eyebrows raised",
  "palace courtyard on a sunny morning",
  { background_text: "사과" },
);

export const kimchiLine = "김치 처음 먹어 봤는데… 생각보다 시다 ㅋㅋ";
export const kimchiPhoto = v2(
  kimchiLine,
  "Mina making a sour scrunched face right after tasting kimchi, chopsticks in hand",
  "guesthouse shared kitchen in the evening",
  { expression: "surprised" },
);

export const tteokLine = "*떡볶이를 하나 집어 주며* 이거 먹어 봐, 진짜 맛있어!";
export const tteokPhoto = v2(
  tteokLine,
  "Doyun laughing and holding out a rice cake on a fork across a tteokbokki table",
  "small snack bar near Hongdae at night",
  { learner: "back_view", shot: "over_shoulder" },
);
