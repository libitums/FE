import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@lynx-js/react/testing-library";

import type { AnswerResult } from "../../lib/answer-result";
import { recognized, stubSpeechHost } from "../../lib/speech-host.test-support";
import type { CatalogRoleplayTurn } from "../catalog-final/catalog-final.contract";
import { RoleplayTalkScreen } from "./RoleplayTalkScreen";

// `ui` 계층(QA F1-13): 「한국어 보기」로 대사를 보고 맞힌 턴 수가 끝에 한 번 올리는 결과에 실린다 — 결과 화면이 그 수로
// 만점(PERFECT)을 거른다.

const insets = { top: 0, bottom: 0, left: 0, right: 0 };
const turns: readonly [CatalogRoleplayTurn, CatalogRoleplayTurn] = [
  {
    id: "RP-01",
    instruction: "What do you say?",
    line: { ko: "봉투 드릴까요?", roman: null, en: "(봉투 드릴까요?)" },
    tiles: [{ ko: "아니요, 괜찮아요.", roman: "" }],
    accepted: ["아니요, 괜찮아요."],
    replyTranslation: "No, I'm fine.",
    imageUrl: null,
  },
  {
    id: "RP-02",
    instruction: "What do you say?",
    line: { ko: "삼천 원입니다.", roman: null, en: "(삼천 원입니다.)" },
    tiles: [{ ko: "카드로 할게요.", roman: "" }],
    accepted: ["카드로 할게요."],
    replyTranslation: "I'll pay by card.",
    imageUrl: null,
  },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const id = (testId: string) => screen.getByTestId(testId);
const tapButton = (testId: string) =>
  fireEvent.tap(within(id(testId)).getByTestId("ui-lynx-button"), {});

test("[RT-H1] 첫 턴을 한국어 보기 뒤 맞히고 둘째 턴을 그냥 맞히면 결과에 정답 보기 수 1이 실린다", () => {
  stubSpeechHost({
    result: (attempt) => recognized(attempt === 0 ? "아니요 괜찮아요" : "카드로 할게요"),
  });
  const onFinish =
    vi.fn<(results: readonly AnswerResult[], skipped: number, revealed: number) => void>();
  render(
    <RoleplayTalkScreen
      insets={insets}
      ordinal={1}
      counterpartName="점원"
      turns={turns}
      wildcards={[]}
      onFinish={onFinish}
      onExit={vi.fn()}
    />,
  );

  fireEvent.tap(id("roleplay-talk-show-hint"), {});
  tapButton("roleplay-talk-show-korean");
  fireEvent.tap(id("roleplay-mic-button"), {});
  tapButton("roleplay-talk-next");
  fireEvent.tap(id("roleplay-mic-button"), {});
  tapButton("roleplay-talk-next");

  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(onFinish).toHaveBeenCalledWith(["correct", "correct"], 0, 1);
});
