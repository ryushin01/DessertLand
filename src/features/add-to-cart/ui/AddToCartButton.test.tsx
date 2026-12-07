import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { cartAnnouncementAtom, cartLinesAtom } from "@/entities/cart";
import { OVERRIDES_KEY } from "@/entities/product";
import messages from "@/shared/i18n/messages/ko.json";

import { AddToCartButton } from "./AddToCartButton";

// 어드민 수정값은 공개 데모에서만 읽습니다. 테스트 환경은 데모가 꺼져 있어(vitest.config.ts) 켜 둡니다.
vi.mock("@/shared/config", () => ({ DEMO_MODE: true }));

function renderButton() {
  const store = createStore();
  render(
    <Provider store={store}>
      <NextIntlClientProvider locale="ko" messages={messages}>
        <AddToCartButton slug="tiramisu">담기</AddToCartButton>
      </NextIntlClientProvider>
    </Provider>,
  );
  return store;
}

describe("AddToCartButton", () => {
  beforeEach(() => localStorage.clear());

  it("누르면 장바구니에 담고 담은 상품 이름을 알립니다", async () => {
    const store = renderButton();
    await userEvent.setup().click(screen.getByRole("button", { name: "담기" }));
    expect(store.get(cartLinesAtom)).toEqual([{ slug: "tiramisu", quantity: 1 }]);
    expect(store.get(cartAnnouncementAtom)).toContain("티라미수");
  });

  it("공개 데모에서 어드민이 고친 이름으로 알립니다", async () => {
    localStorage.setItem(
      OVERRIDES_KEY,
      JSON.stringify({ tiramisu: { name: { ko: "새 이름 티라미수" } } }),
    );
    const store = renderButton();
    await userEvent.setup().click(screen.getByRole("button", { name: "담기" }));
    expect(store.get(cartAnnouncementAtom)).toContain("새 이름 티라미수");
  });
});
