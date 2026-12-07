import { describe, expect, test } from "vitest";

import { hasForeignLetter } from "./mission-guards.ts";
import { cleanReply, stripMarkup, stripScript } from "./mission-reply-clean.ts";
import { loadMissionFiles } from "./mission-test-data.ts";
import { settleReply } from "./mission-turn-parts.ts";
import type { MissionTurnContext } from "./mission-turn-row.ts";

// 상대역 답의 표기 다듬기(2026-12-01) — 미션 여덟 QA(u02)에서 나온 행동 지문의 한자 「确인」과 답 끝의 `<br>`.

const speech = (text: string) => ({ kind: "speech" as const, text });
const action = (text: string) => ({ kind: "action" as const, text });
const checkin = loadMissionFiles().find((mission) => mission.id === "u02-checkin");
if (checkin === undefined) throw new Error("u02-checkin 미션 파일이 없습니다");

describe("상대역 답의 표기 다듬기", () => {
  test("MC1. 한자 · 가나 판정은 교정 거르개와 같은 함수 — 한글 · 라틴 · 숫자 · 문장 부호는 괜찮다", () => {
    expect(hasForeignLetter("여권을 받아 确인하고")).toBe(true);
    expect(hasForeignLetter("ありがとう")).toBe(true);
    expect(hasForeignLetter("와이파이 비밀번호는 duruduru예요. 201호, 11시!")).toBe(false);
  });

  test("MC2. 태그 · 마크다운은 지우고 줄바꿈 태그는 문장 경계로", () => {
    expect(stripMarkup("와이파이 비밀번호도 필요하시면 말씀해 주세요.\n<br>")).toBe(
      "와이파이 비밀번호도 필요하시면 말씀해 주세요.",
    );
    expect(stripMarkup("네, 알겠습니다<br>방은 201호예요")).toBe("네, 알겠습니다. 방은 201호예요");
    expect(stripMarkup("**방은** `201호`예요. <b>2층</b>이에요.")).toBe(
      "방은 201호예요. 2층이에요.",
    );
    expect(stripMarkup("- 며칠 묵으시죠?")).toBe("며칠 묵으시죠?");
  });

  test("MC3. 비한글 글자가 든 문장은 말 · 행동 조각 모두에서 버리고, 판이 끝나는 턴에도 거른다", () => {
    const out = stripScript([
      action("여권을 받아 确인하고 공책에 적는다"),
      speech("감사합니다. 確認했어요. 며칠 묵으시죠?"),
    ]);
    expect(out).toEqual({
      segments: [speech("감사합니다. 며칠 묵으시죠?")],
      markup: false,
      foreign: true,
    });
    const ending = cleanReply(checkin, [], [speech("잘 쉬어요. 좋은 하루 보내세요<br>")], true);
    expect(ending).toEqual({
      segments: [speech("잘 쉬어요. 좋은 하루 보내세요.")],
      issues: ["markup"],
      speechLeft: true,
    });
  });

  test("MC4. 말이 하나도 안 남으면 한 번 다시 만들고, 그래도 비한글뿐이면 안전한 한 줄", async () => {
    const context = {
      mission: checkin,
      progress: { goalsDone: [], learnerTurns: 0, hintsUsed: 0 },
    } as unknown as MissionTurnContext;
    const reply = (text: string) => ({
      segments: [speech(text)],
      stateText: null,
      firstDeltaMs: 1,
      totalMs: 2,
    });
    const retried = await settleReply(context, reply("確認します。"), null, async () =>
      reply("여권 좀 보여 주세요."),
    );
    expect(retried).toMatchObject({
      outcome: "retried:foreign",
      result: { segments: [speech("여권 좀 보여 주세요.")] },
    });
    const fallback = await settleReply(context, reply("確認します。"), null, async () =>
      reply("少々お待ちください。"),
    );
    expect(fallback).toMatchObject({
      outcome: "fallback",
      result: { segments: [speech("네? 다시 한번 말해 주세요.")] },
    });
  });
});
