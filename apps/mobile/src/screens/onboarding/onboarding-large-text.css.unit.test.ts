import { describe, expect, it } from "vitest";

import {
  cssDeclaration,
  cssRuleBody,
  readCssWithoutComments,
} from "../../lib/wcag-contrast.test-support";

// `unit` 계층(QA-U5): 글자 배율 2.0에서 첫 소개 화면 카드 글자가 겹치던 것. 카드 영역 고정 높이 안에서 Lynx flex 항목은
// 내용 높이 아래로도 줄어(웹의 자동 최소 크기가 없음) 둘째 스텝 앞 카드(절대 배치 · 높이 = 영역 - 48)의 표현 · 로마자 ·
// 재생 단추가 서로 덮었고, 첫 스텝 대화 카드는 버블을 반쯤 잘랐습니다. 큰 글자 배치(`*-grow` · `onboarding-screen-large`)
// 에서는 카드가 `flex-basis: auto`로 내용 높이를 재고 줄지 않으며(`flex-shrink: 0`), 앞 카드는 흐름에 서서 묶음을 키웁니다.

const story = readCssWithoutComments("src/screens/onboarding/onboarding-story-cards.css");
const quiz = readCssWithoutComments("src/screens/onboarding/onboarding-quiz-cards.css");
const unit = readCssWithoutComments("src/screens/onboarding/onboarding-unit-card.css");
const declaration = (css: string, selector: RegExp, property: string): string | undefined =>
  cssDeclaration(cssRuleBody(css, selector), property);

const screenCss = readCssWithoutComments("src/screens/onboarding/onboarding-screen.css");

describe("스크롤 내용 — 큰 글자", () => {
  it("[LT9] 스크롤 내용이 쌓임 맥락(z-index 0)을 세워, z-index가 있는 카드 · 인물도 스크롤을 따라간다", () => {
    // 큰 글자에서는 카드가 자라 제목 · 본문이 스크롤로 내려갑니다. 맥락이 없으면 Lynx가 z-index 카드를 따로 합성해
    // 스크롤해도 카드는 서 있고 제목 · 본문만 그 밑으로 올라가 겹쳤습니다(iOS AX2 시뮬레이터).
    const content = cssRuleBody(screenCss, /\.onboarding-screen-large \.onboarding-screen-content/);
    expect(cssDeclaration(content, "position")).toBe("relative");
    expect(cssDeclaration(content, "z-index")).toBe("0");
  });
});

describe("첫 스텝 대화 카드 — 큰 글자", () => {
  it("[LT1] 슬롯부터 버블 묶음까지 내용 높이를 따르고 줄지 않으며, 높이 상한 · 자르기가 없다", () => {
    const slot = cssRuleBody(story, /\.onboarding-screen-chat-grow/);
    expect(cssDeclaration(slot, "flex")).toBe("0 0 auto");
    expect(cssDeclaration(slot, "max-height")).toBeUndefined();
    expect(
      declaration(
        story,
        /\.onboarding-screen-chat-grow \.ui-lynx-card,\s*\.onboarding-screen-chat-grow \.ui-lynx-card-regions,\s*\.onboarding-screen-chat-grow \.ui-lynx-card-content,\s*\.onboarding-screen-chat-grow \.onboarding-screen-chat-list/,
        "flex",
      ),
    ).toBe("0 0 auto");
    expect(
      declaration(story, /\.onboarding-screen-chat-grow \.onboarding-screen-chat-list/, "overflow"),
    ).toBe("visible");
  });

  it("[LT2] 그림 카드는 대화 카드에 밀려도 최소 높이를 지킨다", () => {
    expect(
      declaration(story, /\.onboarding-screen-large \.onboarding-screen-hero/, "min-height"),
    ).toBe("var(--libitum-spacing-96)");
  });

  it("[LT8] 카드 묶음은 0 기준이 아니라 내용 높이로 카드 영역을 키운다(0이면 영역이 최소 높이에 머물러 넘친다)", () => {
    expect(declaration(story, /\.onboarding-screen-large \.onboarding-screen-cards/, "flex")).toBe(
      "1 0 auto",
    );
  });
});

describe("둘째 스텝 겹친 카드 — 큰 글자", () => {
  it("[LT3] 묶음은 뒤 카드 몫 48을 위에 비우고 세로 flex이며, 내용 높이로 카드 영역을 키운다", () => {
    const stack = cssRuleBody(quiz, /\.onboarding-screen-stack-grow/);
    expect(cssDeclaration(stack, "flex")).toBe("1 0 auto");
    expect(cssDeclaration(stack, "display")).toBe("flex");
    expect(cssDeclaration(stack, "flex-direction")).toBe("column");
    expect(cssDeclaration(stack, "padding-top")).toBe("var(--libitum-spacing-48)");
  });

  it("[LT4] 앞 카드는 흐름에 서서 내용만큼 자라고, 고정 높이가 없다", () => {
    const front = cssRuleBody(quiz, /\.onboarding-screen-stack-card-grow-front/);
    expect(cssDeclaration(front, "position")).toBe("relative");
    expect(cssDeclaration(front, "flex")).toBe("1 0 auto");
    // 공통 규칙에는 높이도 위치도 없습니다 — 위치를 앞 카드에서 덮어쓰면 선언 순서에 기댑니다.
    const base = cssRuleBody(quiz, /\.onboarding-screen-stack-card-grow/);
    expect(cssDeclaration(base, "height")).toBeUndefined();
    expect(cssDeclaration(base, "position")).toBeUndefined();
  });

  it("[LT5] 뒤 카드 둘은 높이 대신 위 · 아래 끝으로 앞 카드 뒤에 24씩 드러난다", () => {
    const back = cssRuleBody(quiz, /\.onboarding-screen-stack-card-grow-back/);
    const middle = cssRuleBody(quiz, /\.onboarding-screen-stack-card-grow-middle/);
    expect([cssDeclaration(back, "position"), cssDeclaration(middle, "position")]).toEqual([
      "absolute",
      "absolute",
    ]);
    expect([cssDeclaration(back, "top"), cssDeclaration(back, "bottom")]).toEqual([
      "0",
      "var(--libitum-spacing-48)",
    ]);
    expect([cssDeclaration(middle, "top"), cssDeclaration(middle, "bottom")]).toEqual([
      "var(--libitum-spacing-24)",
      "var(--libitum-spacing-24)",
    ]);
  });

  it("[LT6] 앞 카드 안 사슬(카드 → 문항 → 가운데)이 내용 높이를 따르고 줄지 않는다", () => {
    expect(
      declaration(
        quiz,
        /\.onboarding-screen-stack-card-grow \.ui-lynx-card,\s*\.onboarding-screen-stack-card-grow \.ui-lynx-card-regions,\s*\.onboarding-screen-stack-card-grow \.ui-lynx-card-content,\s*\.onboarding-screen-stack-card-grow \.onboarding-screen-quiz,\s*\.onboarding-screen-stack-card-grow \.onboarding-screen-quiz-prompt/,
        "flex",
      ),
    ).toBe("1 0 auto");
  });
});

describe("셋째 스텝 유닛 카드 — 큰 글자", () => {
  it("[LT7] 카드 사슬이 내용 높이를 따르고 줄지 않는다", () => {
    expect(
      declaration(
        unit,
        /\.onboarding-screen-large \.onboarding-screen-unit-area,\s*\.onboarding-screen-large \.onboarding-screen-unit-area \.ui-lynx-card,\s*\.onboarding-screen-large \.onboarding-screen-unit-area \.ui-lynx-card-regions,\s*\.onboarding-screen-large \.onboarding-screen-unit-area \.ui-lynx-card-content,\s*\.onboarding-screen-large \.onboarding-screen-unit/,
        "flex",
      ),
    ).toBe("1 0 auto");
  });
});
