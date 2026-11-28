import { describe, expect, it } from "vitest";

import {
  cssDeclaration,
  cssRuleBody,
  readCssWithoutComments,
} from "../../lib/wcag-contrast.test-support";

// `unit` 계층(QA F5-1): 메신저 무료 다 씀 판에서 Chat Plus 카드 폭이 0에 가깝게 줄어 글자가 세로로 한 자씩 서던 것.
// 판의 스크롤 내용은 가운데 정렬(`align-items: center`)이라 카드 묶음이 내용 폭으로 줄고, 카드 가운데 칸(`flex: 1`)은 내용 폭
// 계산에서 0이 되어(Android · iOS 둘 다) 묶음 폭이 그림 · 가격 칸만큼만 남았습니다. 묶음은 부모 정렬과 상관없이 늘 판 폭을 채워야 합니다.

const css = readCssWithoutComments("src/screens/plans/plans.css");
const cardCss = readCssWithoutComments("src/screens/plans/plan-card.css");

describe("plans.css — 맥락 카드 묶음", () => {
  it("[PO1] 묶음은 부모가 가운데 정렬이어도 가로로 늘어나 폭을 채운다", () => {
    expect(cssDeclaration(cssRuleBody(css, /\.plan-offer/), "align-self")).toBe("stretch");
  });
});

describe("plan-card.css — 맥락 카드 꺾쇠(D2-B 2026-11-28)", () => {
  it("[PO2] 꺾쇠는 20 × 20, 가격 칸과 8 띄운다", () => {
    const body = cssRuleBody(cardCss, /\.plan-card-chevron/);
    expect(cssDeclaration(body, "width")).toBe("20px");
    expect(cssDeclaration(body, "height")).toBe("20px");
    expect(cssDeclaration(body, "margin-left")).toBe("var(--libitum-spacing-8)");
  });
});
