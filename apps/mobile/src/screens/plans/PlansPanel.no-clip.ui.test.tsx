import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@lynx-js/react/testing-library";

import { backHandlers } from "../../lib/back-handler";
import type { RestoreResult } from "../../lib/purchase-bridge";
import { UiCopyContext, uiCopyFor } from "../../lib/ui-copy";
import { PlansScreen } from "./PlansScreen";
import { plansTestIds as ids } from "./plans.contract";
import { catalogV1, usdOffers } from "./plans.test-support";

// `ui` 계층(NC1 ~ NC3, QA I4-4): 심사가 요구하는 글(구독 고지 전문 · 자동 갱신 한 줄 · 가격 · 기간 · 약관 링크)과 구매 단추 글은
// 줄 수 제한 없이 줄을 바꿉니다 — 큰 글씨 · 긴 언어에서 `text-maxline="1"`이 단추의 요금제 이름을 잘랐습니다(iOS 접근성 큰 글씨).

function setFontScale(value: number | undefined): void {
  (lynx as unknown as { __globalProps: unknown }).__globalProps =
    value === undefined ? undefined : { fontScale: value };
}

afterEach(() => {
  setFontScale(undefined);
  cleanup();
  while (backHandlers.runTop()) {
    /* 남은 핸들러를 비웁니다 */
  }
});

function mount() {
  render(
    <UiCopyContext.Provider value={uiCopyFor("my")}>
      <PlansScreen
        catalog={catalogV1}
        offers={usdOffers}
        focus={null}
        platform="ios"
        onSelect={vi.fn(async () => ({ kind: "unavailable" as const }))}
        onRestore={vi.fn<() => Promise<RestoreResult>>(async () => ({ kind: "unavailable" }))}
        onBack={vi.fn()}
      />
    </UiCopyContext.Provider>,
  );
}

const maxlines = (root: Element) =>
  [root, ...Array.from(root.querySelectorAll("*"))]
    .map((node) => node.getAttribute("text-maxline"))
    .filter((value) => value !== null);

test("NC1 구매 단추의 이름 줄 · 가격 줄은 줄 수 제한이 없다 — 큰 글씨에서 다음 줄로 넘어간다", () => {
  mount();
  expect(screen.getByTestId(`${ids.continue}-title`).getAttribute("text-maxline")).toBeNull();
  expect(screen.getByTestId(`${ids.continue}-detail`).getAttribute("text-maxline")).toBeNull();
  expect(screen.getByTestId(`${ids.continue}-detail`)).toHaveTextContent("$11.99 / လ");
});

test("NC2 카드 가격 · 기간, 고지 전문, 자동 갱신 한 줄 · 약관 링크 어디에도 줄 수 제한이 없다", () => {
  mount();
  for (const id of ["unlimited_tickets", "chat_plus", "premium"] as const) {
    expect(maxlines(screen.getByTestId(ids.price(id)))).toEqual([]);
  }
  expect(maxlines(screen.getByTestId(ids.terms))).toEqual([]);
  expect(screen.getByTestId(ids.terms)).toHaveTextContent("ပယ်ဖျက်နိုင်ပါသည်။");
  expect(maxlines(screen.getByTestId(ids.termsLine))).toEqual([]);
});

test("NC3 접근성 큰 글씨(AX5 ≈ 3.1)면 구매 단추 · 고지 한 줄이 스크롤 안에 선다 — 바닥이 화면을 다 덮어 카드 · 고지 전문에 닿지 못했다", () => {
  setFontScale(3.1);
  mount();
  const scroll = screen.getByTestId(ids.scroll);
  expect(scroll.contains(screen.getByTestId(ids.footer))).toBe(true);
  expect(scroll.contains(screen.getByTestId(ids.continue))).toBe(true);
  expect(scroll.contains(screen.getByTestId(ids.termsLine))).toBe(true);
  cleanup();

  setFontScale(1);
  mount();
  expect(screen.getByTestId(ids.scroll).contains(screen.getByTestId(ids.footer))).toBe(false);
  expect(screen.getByTestId(ids.continue)).toBeTruthy();
});
