// 자동 푸시 캠페인의 타입입니다(ADR-0130 D12).

export type CopyEntry = { title: string; body: string };
export type Copy = Record<string, CopyEntry>;

/** 서버가 읽은 학습자 한 사람입니다(`push_campaign_learners()` 한 행). */
export type CampaignLearner = {
  userId: string;
  lastActiveMs: number;
  name: string;
  country: string | null;
  catalogProgress: Record<string, unknown> | null;
  lastCampaignMs: number | null;
};

/** 에피소드 카탈로그 — 순서대로, 단계 id · 영어 이름 · 상대 인물(한국어). */
export type CatalogEpisode = { id: string; steps: string[]; title: string; character: string };

export type StoryOption = { hook_name?: string; text?: Record<string, string> };
export type StoryUnits = Record<string, { title_en?: string; after?: Record<string, unknown> }>;

export type StoryPlace = { unitId: string; stepId: string; nextEpisodeId: string | null };

export type SegmentId =
  | "tutorial-cover"
  | "tutorial-lesson1"
  | "tutorial-lesson2"
  | "tutorial-rest"
  | "episode-next"
  | "episode-mid"
  | "all-done";

/** 문구 묶음 — 세그먼트 여럿이 같은 단계 문구를 씁니다(튜토리얼 넷 → tutorial). */
export type Stage = "tutorial" | "next" | "mid";

/** 문구 열쇠 — 세그먼트 문구가 있으면 그것, 없으면 단계 문구(튜토리얼 넷은 세그먼트별, 개정 ⟨2026-11-29 문구⟩). */
export type CopyKey = SegmentId | Stage;

/** 하루 두 번의 발송 자리입니다. */
export type Slot = "noon" | "evening";

/** 단계마다 문구 — 점심 · 저녁은 매일 단계, 복귀는 그 뒤. 여럿이면 날마다 돌려 씁니다. */
export type StageCopy = { noon: Copy[]; evening: Copy[]; winback: Copy[] };

export type CampaignConfig = {
  /** 이 현지 시(0~23)에 든 사람에게만 보냅니다. 매시 돌면 시간대마다 점심 · 저녁 한 번씩 닿습니다. */
  localHours: Record<Slot, number>;
  /** 이 시간 안에 앱을 쓴 사람은 건너뜁니다 — 오늘 이미 공부한 사람에게 보내지 않습니다. */
  minIdleHours: number;
  /** 다른 알림(선톡 · 스토리 포함)이 이 시간 안에 배정됐으면 건너뜁니다. */
  minGapHours: number;
  /** 쉰 지 이 날수 미만이면 매일 단계(칸에 따라 하루 1 · 2번). 마지막 날 저녁은 「매일 알림을 멈춘다」는 알림입니다. */
  dailyDays: number;
  /** 매일 단계 뒤 — 쉰 날수가 이 값인 날 저녁에만 복귀 알림을 보냅니다. 문구는 몇 번째 복귀인지(이 목록 안 순번)로 돌립니다. */
  winbackDays: readonly number[];
  /** 세그먼트 → 문구 단계(= 묶음 이름 「빈도 · <단계>」). 없는 세그먼트는 보내지 않습니다("no-rule"). */
  stages: Partial<Record<SegmentId, Stage>>;
  /** 문구 — 세그먼트 열쇠가 먼저, 없으면 단계 열쇠. 둘 다 없으면 "no-copy". */
  copy: Partial<Record<CopyKey, StageCopy>>;
  /** 매일 단계의 마지막 알림(단계 공통). */
  lastCopy: Copy;
};

export type PlannedRow = {
  series: string;
  segment: SegmentId;
  userId: string;
  /** 2026-11-29부터 언제나 sent(전원 하루 2번). control은 실험 때 기록 모양 — 묶음(`batchesOf`)이 빼 줍니다. */
  group: "sent" | "control";
  /** 빈도 칸 — 실험 때 a 하루 1번 · b 하루 2번. 2026-11-29부터 언제나 b(이전 기록과 이어 보기). */
  variant: "a" | "b" | null;
  lang: string;
  /** 어떤 문구였는지 — 「daily:noon:0」 · 「daily:last」 · 「winback:1」(그 세그먼트 · 단계 풀 안 번호). 표의 `story_step` 칸에 남깁니다. */
  storyStep: string | null;
  title: string;
  body: string;
};
