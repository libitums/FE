// 롤플레이 목록 화면의 타입 전용 계약입니다 — 구현·JSX를 두지 않습니다.
// **판별자는 `form`입니다** — 목록이 보이는 것이 곧 형태라서 이름이 그 뜻을 말하게 합니다.
// 롤플레이 항목은 본편 에피소드의 이야기 롤플레이(`story`)와, 스위치가 켜졌을 때 그 아래 서는 미션(`mission`, ADR-0193)입니다.

import type { MissionReportBadgeState } from "../roleplay-mission/mission-report-ready";

export type RoleplayUnitForm = "story" | "mission";

/**
 * 본편 에피소드의 롤플레이입니다 — 표지 컷을 보고 최종 테스트의 대사를 말로 주고받습니다(`roleplay-story`).
 * 제목은 에피소드의 영어 제목이고(탭 화면에는 한글을 두지 않습니다), 카드 둘째 줄이 대사 수를 말합니다.
 */
export type StoryRoleplayItem = {
  readonly form: "story";
  /** `story-<episodeId>` — 카드 testid가 다른 항목과 겹치지 않게 접두를 둡니다. */
  readonly unitId: `story-${string}`;
  readonly episodeId: string;
  readonly title: string;
  readonly lineCount: number;
  /** 카드 바탕 그림 — 그 에피소드 표지의 첫 그림(절대 URL). 없으면 단색 면입니다. */
  readonly imageUrl: string | null;
  /**
   * 미션 스위치가 켜져 미션 카드와 나란히 설 때 참 — 둘째 줄 형태 낱말이 「Script」(문서 아이콘)가 됩니다(안 L1). 꺼져 있으면
   * 없음(지금 「Roleplay」 그대로).
   */
  readonly script?: boolean;
};

/**
 * 에피소드에 묶인 롤플레이 미션입니다(ADR-0193 · PRD §4.1) — 대본 없이 자기 말로 과업을 해내고 채점받습니다(`roleplay-mission`).
 * 스위치(`ROLEPLAY_MISSION_READY`)가 켜졌을 때만 섭니다. 카드 둘째 줄이 목표 수와 이 미션 최고 기록을 말합니다.
 * 잠김은 다른 항목처럼 구획이 집니다(그 에피소드를 끝내면 열림 — 서버도 같은 진행 스냅숏으로 판정, PRD §3.2).
 */
export type MissionRoleplayItem = {
  readonly form: "mission";
  /** `mission-<missionId>` */
  readonly unitId: `mission-${string}`;
  readonly episodeId: string;
  readonly missionId: string;
  readonly title: string;
  readonly goalCount: number;
  /** 이 미션 최고 점수. 해 본 적이 없으면 `null`. */
  readonly bestScore: number | null;
  /**
   * 채점 대기 판(`pendingReports`, ADR-0193)의 표시 — 둘째 줄 아래 「Report ready」 알약. 없으면 `null`(지금 카드 그대로).
   * 누르면 미션 route가 곧장 채점 → 리포트로 엽니다.
   */
  readonly reportBadge: MissionReportBadgeState | null;
  readonly imageUrl: string | null;
  /** 이번 판의 값(안 L1 둘째 줄) — 엽전 정액과 오늘 무료가 남았는가. 기록이 있으면 최고 기록이 대신 섭니다. */
  readonly price?: { readonly cost: number; readonly free: boolean };
  /** 구획이 열렸어도 서버가 이 미션을 아직 열지 않았으면(`unlocked: false`) 참 — 대본형 잠김과 같은 표시로 섭니다. */
  readonly locked?: boolean;
};

export type RoleplayItem = StoryRoleplayItem | MissionRoleplayItem;

/** 에피소드를 가려내는 이름입니다 — 카탈로그 에피소드 id와 같은 값입니다. */
export type RoleplayEpisodeId = string;

/**
 * 롤플레이 화면의 한 구획입니다 — 에피소드 하나와 그 에피소드의 롤플레이 항목들입니다.
 *
 * **잠김은 항목이 아니라 구획이 집니다.** 롤플레이는 에피소드 단위로 열리므로
 * (여정에서 그 에피소드를 다 끝내면 한꺼번에), 항목마다 상태를 두면 「같은 에피소드인데
 * 하나만 열린」 상태를 타입이 표현할 수 있게 됩니다. `RoleplayItem`에 상태 필드가 없다는
 * 위의 약속은 그대로입니다.
 */
/** 결제 롤플레이를 가려내는 이름입니다. 여정의 유닛 id와 겹치지 않습니다. */
export type PremiumRoleplayId = string;

/**
 * 결제 사용자를 위한 롤플레이 하나입니다. 그 에피소드와 닮은 상황을 더 연습하게 합니다.
 *
 * **열 화면을 가리키는 필드가 없습니다.** 컨텐츠도 결제도 아직 없어, 오늘 이 항목은
 * 카드로 서기만 하는 예고입니다(`roleplay-premium-items.ts`).
 */
export type PremiumRoleplayItem = {
  readonly id: PremiumRoleplayId;
  readonly title: string;
  /** 카드의 둘째 줄입니다 — 무엇을 연습하는지 한 줄로 말합니다. */
  readonly situation: string;
};

/**
 * 결제 롤플레이 카드가 막혀 있는 까닭입니다. 둘은 여는 방법이 다르므로 같은 자물쇠로
 * 그리지 않습니다 — `episode`는 여정을 더 하면 열리고, `payment`는 결제하면 열립니다.
 *
 * 「열림」이 없습니다. 결제한 사용자가 없고 열 화면도 없어, 그 상태는 오늘 표현할 수
 * 없습니다.
 */
export type PremiumRoleplayLock = "episode" | "payment";

export type RoleplaySection = {
  readonly episodeId: RoleplayEpisodeId;
  /** 구획 머리의 첫 줄입니다 — `Episode 0.` */
  readonly label: string;
  /** 구획 머리의 둘째 줄입니다 — 에피소드의 이름입니다. */
  readonly title: string;
  readonly unlocked: boolean;
  readonly items: readonly RoleplayItem[];
  /** 결제 롤플레이입니다. 없으면 빈 목록이고, 그때 구획은 둘째 줄을 그리지 않습니다. */
  readonly premiumItems: readonly PremiumRoleplayItem[];
};

export type RoleplayListScreenProps = {
  readonly sections: readonly RoleplaySection[];
  readonly onSelectItem: (item: RoleplayItem) => void;
  readonly onViewAll: (episodeId: RoleplayEpisodeId) => void;
  /** 플러스 안내가 뜨고 질 때 부릅니다 — 전역 머리를 그 동안 낭독에서 가리는 데 씁니다. */
  readonly onLayerChange?: (open: boolean) => void;
};

/** 에피소드 하나의 항목을 세로로 펼친 화면입니다 — 구획 머리의 `전체 보기`가 엽니다. */
export type RoleplayEpisodeScreenProps = {
  readonly section: RoleplaySection;
  readonly onSelectItem: (item: RoleplayItem) => void;
  readonly onExit: () => void;
};

/**
 * `row`는 가로 줄에 서는 고정 폭 카드이고 `list`는 세로 목록에 서는 줄 폭 카드입니다.
 * 생김새는 같고 폭만 다릅니다.
 */
export type RoleplayCardLayout = "row" | "list";

export type RoleplayCardProps = {
  readonly item: RoleplayItem;
  readonly locked: boolean;
  readonly layout: RoleplayCardLayout;
  readonly onSelect: (item: RoleplayItem) => void;
};

export type PremiumRoleplayCardProps = {
  readonly item: PremiumRoleplayItem;
  readonly lock: PremiumRoleplayLock;
  readonly onSelect: (item: PremiumRoleplayItem) => void;
};

export type RoleplayListTestId =
  | "roleplay-list-screen-title"
  | "roleplay-list-screen-scroll"
  | "roleplay-list-screen-list"
  | `roleplay-list-section-${RoleplayEpisodeId}`
  | `roleplay-list-section-header-${RoleplayEpisodeId}`
  | `roleplay-list-section-view-all-${RoleplayEpisodeId}`
  | `roleplay-list-section-row-${RoleplayEpisodeId}`
  | `roleplay-list-section-premium-${RoleplayEpisodeId}`
  | `roleplay-list-section-premium-header-${RoleplayEpisodeId}`
  | `roleplay-list-section-premium-row-${RoleplayEpisodeId}`
  | `roleplay-premium-card-${PremiumRoleplayId}`
  | `roleplay-premium-card-badge-${PremiumRoleplayId}`
  | `roleplay-premium-card-lock-${PremiumRoleplayId}`
  | `roleplay-premium-card-title-${PremiumRoleplayId}`
  | `roleplay-premium-card-situation-${PremiumRoleplayId}`
  | "roleplay-list-premium-notice"
  | "roleplay-episode-screen-exit"
  | "roleplay-episode-screen-title"
  | "roleplay-episode-screen-scroll"
  | "roleplay-episode-screen-list"
  | `roleplay-list-item-${RoleplayItem["unitId"]}`
  | `roleplay-list-item-lock-${RoleplayItem["unitId"]}`
  | `roleplay-list-item-title-${RoleplayItem["unitId"]}`
  | `roleplay-list-item-form-${RoleplayItem["unitId"]}`;
