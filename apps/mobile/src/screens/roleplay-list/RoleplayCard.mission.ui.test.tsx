import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@lynx-js/react/testing-library";

import type { RoleplayItem } from "./roleplay-list.contract";
import { RoleplayCard } from "./RoleplayCard";

// `ui` 계층(RCM-UI1 ~): 롤플레이 목록의 미션 카드 안 L1(2026-11-29 사용자 결정) — 같은 160×190 틀에 주황 테 · 띠 · 「MISSION」 배지,
// 둘째 줄 「n goals · 값 / Best」(과녁 아이콘), 대본형은 미션이 켜졌을 때만 「Script · n lines」(문서 아이콘), Report ready는 초록 알약.
// 테스트는 미션 코드가 번들에 든 빌드(`__ROLEPLAY_MISSION_IN_BUNDLE__` = true)입니다 — 꺼진 release의 모양은 [MI1]과 ME-S 검사가 지킵니다.

afterEach(() => {
  cleanup();
});

const mission = (overrides: Partial<Extract<RoleplayItem, { form: "mission" }>> = {}) =>
  ({
    form: "mission",
    unitId: "mission-u01-water",
    episodeId: "u01-water",
    missionId: "u01-water",
    title: "Pay at the convenience store",
    goalCount: 4,
    bestScore: null,
    reportBadge: null,
    imageUrl: null,
    price: { cost: 5, free: false },
    ...overrides,
  }) as const satisfies RoleplayItem;

const story = (script: boolean): RoleplayItem => ({
  form: "story",
  unitId: "story-u01-water",
  episodeId: "u01-water",
  title: "Buying Water",
  lineCount: 3,
  imageUrl: null,
  ...(script ? { script: true } : {}),
});

const id = (testId: string) => screen.getByTestId(testId);

test("RCM-UI1 미션 카드 — 「MISSION」 배지 · 테 · 띠, 둘째 줄은 목표 수 · 엽전 값(과녁 아이콘), 낭독은 Mission을 앞에", () => {
  render(<RoleplayCard item={mission()} locked={false} layout="row" onSelect={() => undefined} />);
  const decor = id("roleplay-list-item-decor-mission-u01-water");
  expect(decor).toHaveTextContent("MISSION");
  expect(decor).toHaveAttribute("accessibility-elements-hidden", "true");
  expect(id("roleplay-list-item-form-mission-u01-water")).toHaveTextContent("4 goals · 5 Yeopjeon");
  expect(id("roleplay-list-item-mission-u01-water")).toHaveAttribute(
    "accessibility-label",
    "Pay at the convenience store, Mission · 4 goals · 5 Yeopjeon",
  );
});

test("RCM-UI2 기록이 있으면 Best, 채점 대기 판은 초록 「Report ready」 알약(체크)", () => {
  render(
    <RoleplayCard
      item={mission({ bestScore: 73, reportBadge: "ready" })}
      locked={false}
      layout="row"
      onSelect={() => undefined}
    />,
  );
  expect(id("roleplay-list-item-form-mission-u01-water")).toHaveTextContent("4 goals · Best 73");
  const badge = id("roleplay-mission-report-ready-u01-water");
  expect(badge).toHaveTextContent("Report ready");
  expect(badge.querySelector("svg")).not.toBeNull();
});

test("RCM-UI3 잠긴 미션 카드 — 꾸밈은 흐리게 남고 자물쇠 막이 선다", () => {
  render(<RoleplayCard item={mission()} locked={true} layout="row" onSelect={() => undefined} />);
  expect(id("roleplay-list-item-decor-mission-u01-water").getAttribute("class")).toContain(
    "mission-card-decor-locked",
  );
  expect(id("roleplay-list-item-lock-mission-u01-water")).toBeInTheDocument();
});

test("RCM-UI4 대본형 — 미션이 켜졌을 때만 「Script · n lines」, 아니면 지금 「Roleplay · n lines」 그대로(꾸밈 없음)", () => {
  render(
    <RoleplayCard item={story(true)} locked={false} layout="row" onSelect={() => undefined} />,
  );
  expect(id("roleplay-list-item-form-story-u01-water")).toHaveTextContent("Script · 3 lines");
  expect(screen.queryByTestId("roleplay-list-item-decor-story-u01-water")).toBeNull();
  cleanup();
  render(
    <RoleplayCard item={story(false)} locked={false} layout="row" onSelect={() => undefined} />,
  );
  const form = id("roleplay-list-item-form-story-u01-water");
  expect(form).toHaveTextContent("Roleplay · 3 lines");
  expect(within(id("roleplay-list-item-story-u01-water")).queryAllByText(/Script/)).toHaveLength(0);
});
