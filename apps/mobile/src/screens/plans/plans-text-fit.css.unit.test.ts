import { describe, expect, it } from "vitest";

import {
  cssDeclaration,
  cssRuleBody,
  readCssWithoutComments,
} from "../../lib/wcag-contrast.test-support";

// `unit` 계층(QA I4-4): 미얀마어 요금제 화면의 고지 글 — 11px 글에 15px 고정 줄 간격이라 위아래로 쌓이는 미얀마 글자가 줄끼리 닿았습니다.
// 앱의 미얀마어 줄 간격(`.app-lang-my`, ADR-0158 개정 — 글자 크기의 약 1.75배)은 토큰만 다시 정하므로, px로 적은 이 글들은 따로 넓힙니다.
// 줄 수 제한을 뗀 구매 단추 두 줄은 줄이 바뀌어도 가운데에 섭니다.

const css = readCssWithoutComments("src/screens/plans/plans.css");
const declaration = (selector: RegExp, property: string): string | undefined =>
  cssDeclaration(cssRuleBody(css, selector), property);
const px = (value: string | undefined): number => Number((value ?? "").replace("px", ""));

describe("plans.css — 잘리지 않는 고지 · 구매 단추", () => {
  it("[TF1] 미얀마어면 고지 글 · 링크의 줄 간격이 글자 크기의 1.75배 이상이다", () => {
    const fontSize = px(declaration(/\.plans-terms-text,\s*\.plans-terms-link/, "font-size"));
    expect(fontSize).toBe(11);
    const myanmar = px(
      declaration(
        /\.app-lang-my \.plans-terms-text,\s*\.app-lang-my \.plans-terms-link/,
        "line-height",
      ),
    );
    expect(myanmar).toBeGreaterThanOrEqual(fontSize * 1.75);
  });

  it("[TF2] 미얀마어면 구매 단추 가격 줄의 줄 간격도 1.75배 이상이다", () => {
    const fontSize = px(declaration(/\.plan-cta-detail/, "font-size"));
    const myanmar = px(declaration(/\.app-lang-my \.plan-cta-detail/, "line-height"));
    expect(myanmar).toBeGreaterThanOrEqual(fontSize * 1.75);
  });

  it("[TF3] 구매 단추 두 줄은 줄이 바뀌어도 가운데 정렬이다", () => {
    expect(declaration(/\.plan-cta-title/, "text-align")).toBe("center");
    expect(declaration(/\.plan-cta-detail/, "text-align")).toBe("center");
  });
});
