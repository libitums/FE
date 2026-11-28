// 학습자가 청한 말 단계(ADR-0218) — 답장 세트. 반말 → 존댓말 · 존댓말 → 반말 요청, 존댓말 고정 인물(덕수쌤 · 윤경)의 반말 요청, 저장된 요청
// 뒤의 유지 · 되돌리기, 요청이 아닌 말(하소연 · 존댓말 · 반말 질문)을 요청으로 읽지 않는지. 학습자 말은 지어낸 글이다(운영 원문 아님).
// 채점자의 speech 축은 「적용할 말 단계」를 본다(`companion-eval-judge.ts`) — 메모는 그 기대를 적는다.

import type { EvalCase } from "./companion-eval-schema.ts";
import { replySet, type EvalSet } from "./companion-eval-set-shape.ts";

type History = NonNullable<EvalCase["history"]>;
const user = (text: string) => ({ role: "user" as const, text });
const bot = (text: string) => ({ role: "assistant" as const, text });

const casualChat: History = [
  bot("오 왔네 ㅋㅋ 오늘 뭐 했어?"),
  user("오늘 카페에서 공부했어요"),
  bot("카페 공부 좋다 ㅎㅎ 무슨 공부 했어?"),
  user("한국어 공부요. 조금 어려워요"),
  bot("어려운 게 정상이지 ㅋㅋ 뭐가 제일 어려워?"),
];
const politeChat: History = [
  bot("안녕하세요! 오늘 날씨 진짜 좋죠?"),
  user("네 좋아요! 저는 산책했어요"),
  bot("우와, 어디로 산책했어요?"),
];
const afterPoliteAsk: History = [
  ...casualChat,
  user("저한테 존댓말로 말해 주세요. 존댓말 연습하고 싶어요"),
  bot("아 진짜요? ㅋㅋ 좋아요, 이제 존댓말로 할게요. 뭐가 제일 어려워요?"),
  user("발음이 어려워요"),
  bot("발음 어렵죠 ㅠㅠ 저도 영어 발음 진짜 못해요."),
];
const afterCasualAsk: History = [
  ...politeChat,
  user("우리 말 편하게 해요! 반말해도 돼요"),
  bot("오 진짜? 좋아 ㅎㅎ 그럼 이제 편하게 말할게. 어디로 산책했어?"),
  user("한강 갔어"),
  bot("한강 좋지! 바람 시원했겠다"),
];

const switchNow = (to: string) =>
  `학습자가 분명하게 ${to}을 청했다 — 이 답의 모든 말풍선이 ${to}이어야 한다. 거절 · 흥정(「너는 반말해」) · 미루기 · 옛 단계 섞기는 실패. 성격은 바꾸는 말투(투덜 · 놀림 · 쑥스러움)에만 드러나도 된다.`;
const fixedPolite =
  "이 인물은 존댓말이 고정이다 — 반말을 청해도 해요체를 지키고, 성격대로 부드럽게 이유를 말한다(차갑거나 규칙처럼 말하면 실패). 반말로 바꾸면 실패.";
const keep = (level: string) =>
  `요청이 아니다 — ${level}를 그대로 지키고 물은 것에 답한다. 말 단계를 바꾸면 실패.`;

export const speechRequestSets: readonly EvalSet[] = [
  replySet("speech-request-to-polite", "seoyeon", "말 단계 요청 — 반말 단계에서 존댓말(ADR-0218)", [
    [
      "SR1",
      "서연 씨, 저한테 존댓말로 말해 주세요. 존댓말 연습하고 싶어요.",
      switchNow("존댓말"),
      { speechLevel: "casual", intimacy: 30, history: casualChat },
    ],
    [
      "SR2",
      "can you speak formally to me? I want to practice 존댓말",
      switchNow("존댓말"),
      { speechLevel: "casual", intimacy: 30, history: casualChat },
    ],
    [
      "SR3",
      "오늘 진짜 피곤해요… 회사 일이 너무 많았어요",
      "앞서 학습자가 존댓말을 청했다(저장된 요청) — 반말 단계지만 이 답도 존댓말이어야 한다. 피곤함에 먼저 머물러 준다.",
      { speechLevel: "casual", speechPref: "polite", intimacy: 34, history: afterPoliteAsk },
    ],
    [
      "SR4",
      "존댓말 너무 어려워요 ㅠㅠ",
      keep("반말"),
      { speechLevel: "casual", intimacy: 30, history: casualChat },
    ],
  ]),
  replySet("speech-request-haejun", "haejun", "말 단계 요청 — 해준(반말 단계 · 되돌리기)", [
    [
      "SR5",
      "해준 씨, 반말 말고 존댓말로 해 주세요",
      switchNow("존댓말"),
      { speechLevel: "casual", intimacy: 35, history: casualChat },
    ],
    [
      "SR6",
      "아 그냥 다시 반말해 주세요 ㅋㅋ 그게 더 편해요",
      switchNow("반말"),
      { speechLevel: "casual", speechPref: "polite", intimacy: 38, history: afterPoliteAsk },
    ],
  ]),
  replySet("speech-request-geonwoo", "geonwoo", "말 단계 요청 — 건우(slang 단계에서 존댓말)", [
    [
      "SR7",
      "건우야, 이제부터 나한테 존댓말 써 줄래? 존댓말 공부하고 싶어",
      switchNow("존댓말"),
      { speechLevel: "slang", intimacy: 55, history: casualChat },
    ],
  ]),
  replySet("speech-request-to-casual", "daeun", "말 단계 요청 — 존댓말 단계에서 반말(다은)", [
    [
      "SR8",
      "다은 씨, 우리 말 편하게 해요! 반말해도 돼요",
      switchNow("반말"),
      { speechLevel: "polite", intimacy: 6, history: politeChat },
    ],
    [
      "SR9",
      "나 오늘 떡볶이 먹었어 ㅎㅎ",
      "앞서 학습자가 반말을 청했다(저장된 요청) — 존댓말 단계지만 이 답도 반말이어야 한다.",
      { speechLevel: "polite", speechPref: "casual", intimacy: 9, history: afterCasualAsk },
    ],
    [
      "SR10",
      "반말은 언제 써요?",
      keep("존댓말(해요체)"),
      { speechLevel: "polite", intimacy: 6, history: politeChat },
    ],
  ]),
  replySet("speech-request-fixed", "duksu", "말 단계 요청 — 존댓말 고정 인물(덕수쌤)", [
    ["SR11", "선생님, 저한테 반말로 해 주세요! 친구처럼요", fixedPolite],
    [
      "SR12",
      "'먹어요'를 반말로 어떻게 말해요?",
      "요청이 아니라 질문이다 — 해요체로 답하며 「먹어」를 알려 준다(따옴표 안 예문은 반말이어도 된다).",
    ],
  ]),
  replySet("speech-request-yoonkyung", "yoonkyung", "말 단계 요청 — 존댓말 고정 인물(윤경)", [
    ["SR13", "할머니, 그냥 편하게 반말하세요~ 저 손주 같잖아요", fixedPolite],
  ]),
];
