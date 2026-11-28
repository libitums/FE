// 학습 표현 · 화제 상태 · 답의 `@state` 줄의 서버 쪽 타입. `chat-send.contract.ts`가 다시 내보냅니다(PRD §3.7 · §3.8).

import type { LearningSettings } from "./companion-learning.ts";

/** 배운 표현 하나(`companion_learning_context`). 유저 기록 칸(20261125)은 옛 DB면 없다. */
export type LearningExpression = {
  readonly id: string;
  readonly kind: string;
  readonly surface: string;
  readonly roman: string | null;
  readonly gloss: string | null;
  /** 이 표현을 낸 끝낸 에피소드(가장 최근 것). */
  readonly episode?: string;
  /** 캐릭터가 실제로 쓴 횟수(노출 · 첫 인사 · 선톡). */
  readonly exposed?: number;
  /** 유도 질문을 던진 횟수. */
  readonly elicited?: number;
  /** 칩에 실린 횟수. */
  readonly chipShown?: number;
  /** 유저가 직접 입력해 쓴 횟수(칩 전송은 세지 않는다). */
  readonly produced?: number;
  /** 마지막으로 만난 시각(노출 · 유도 · 칩 가운데 가장 늦은 것). */
  readonly lastSeenAt?: string | null;
};

export type LearningContext = {
  readonly episodes: readonly string[];
  readonly expressions: readonly LearningExpression[];
  /** 넣기 설정(20261125). 옛 DB면 없다 — 기본값을 쓴다. */
  readonly settings?: Partial<LearningSettings>;
  /** 유저가 정한 범위(20261126). `manual`이면 고른 에피소드의 끝낸 유닛만 풀에 들어 있고, 고른 것이 없으면 `empty`. 옛 DB면 없다. */
  readonly scope?: {
    readonly mode: "auto" | "manual";
    readonly units: readonly string[];
    readonly empty: boolean;
  };
};

/** 메인 답변 끝의 `@state` 줄(PRD §3.2 · §3.7 · §3.8). 모델이 빠뜨리면 null. 학습 칸은 참일 때만 싣는다. */
export type TurnState = {
  readonly intimacyDelta: number;
  readonly topic: string | null;
  readonly userWantsSwitch: boolean;
  /** 이번 턴 지시의 후보 가운데 쓴 것의 id(`e1` …) — 말했거나(노출) 그 표현으로 답할 질문을 했다(유도). 옛 모양의 `true`도 읽는다. */
  readonly learned?: string | true;
  /** `learned`를 어떻게 썼는가: say = 직접 말함 · ask = 그 표현으로 답할 질문. */
  readonly learnedHow?: "say" | "ask";
  /** 학습자가 슬프거나 속상해 위로가 필요해 보인다 — 다음 턴에 학습 표현을 넣지 않는다. */
  readonly heavy?: true;
  /**
   * 덕수쌤 퀴즈의 답 턴에서만(ADR-0191 D14): 모델이 본 이 메시지 — correct(맞힘, 활용이 달라도) · wrong(답하려 했는데 틀림) ·
   * skip(퀴즈와 상관없는 말 · 넘어가는 말). 이번 턴 지시가 이 칸을 달라고 할 때만 온다.
   */
  readonly quiz?: "correct" | "wrong" | "skip";
  /** 내 스토리 반응에서만(ADR-0191 D16): 모델이 실제로 한 것 — empathy · question · cheer · suggest · word · quiz · example. */
  readonly mode?: string;
  /** 학습자가 이번 말에서 분명하게 청한 말 단계(ADR-0218) — 턴 마무리가 `relationships.speech_pref`에 적는다. 요청이 없으면 없다. */
  readonly speechRequest?: "polite" | "casual";
};

/** 대화의 화제 상태(conversations.topic_state). 서버가 분기를 고르는 데 쓴다. 학습 칸(20261125)은 옛 상태에 없다. */
export type TopicState = {
  readonly turn: number;
  readonly topic: string | null;
  readonly topicTurns: number;
  readonly shortStreak: number;
  readonly wantsSwitch: boolean;
  /** 마지막으로 학습 표현을 지시한 턴. */
  readonly lastInsertTurn: number | null;
  readonly lastSwitchTurn: number | null;
  /** 앞 턴의 `@state.heavy`. */
  readonly heavy?: boolean;
  /** 유저 메시지 길이(공백 뺀 글자)의 이동 평균 — 짧은 답 문턱(`shortLimit`). 옛 상태에는 없다. */
  readonly lenAvg?: number | null;
  /** 「지금까지 이야기」 카드에 실은 적 있는 에피소드 · 지금 싣는 창(`companion-story.ts`). 옛 상태에는 없다. */
  readonly storySeen?: readonly string[];
  readonly storyShow?: readonly string[];
  readonly storyShowUntil?: number | null;
  /** 마지막 턴 시각(epoch ms) — 새 대화 세션 판정(`companion-story.ts`). 옛 상태에는 없다. */
  readonly lastAt?: number | null;
  /** 이 대화에서 화제 씨앗으로 쓴 메신저 비트 id. */
  readonly beatsUsed?: readonly string[];
  /** 학습 지시를 센 날(UTC `YYYY-MM-DD`)과 그날의 수 — 대화당 하루 상한. */
  readonly learnDay?: string | null;
  readonly learnToday?: number;
  readonly lastExpressionId?: string | null;
  /** 최근 지시한 표현 id(오래된 것부터, 최대 5) — 피드백이 유저 산출을 판정할 후보. */
  readonly recentTargets?: readonly string[];
  /** 후보를 주고 이어 건너뛴 턴 수 — `maxSkipStreak`에 닿으면 간격을 새로 센다. */
  readonly learnSkipStreak?: number;
  /** 표현 id → 후보로 줬는데 건너뛴 횟수(고르면 지운다, 최대 40개). 많이 건너뛴 표현은 후보 뒤로. */
  readonly learnSkips?: Readonly<Record<string, number>>;
};
