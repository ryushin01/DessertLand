import { atom } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";

import { countItems, selectLines, type CartLine } from "./lines";

// 장바구니를 브라우저 localStorage에 JSON으로 저장합니다. 새로고침해도 유지됩니다.
const storage = createJSONStorage<CartLine[]>(() => localStorage);

/** 서버 렌더링과 어긋나지 않도록 저장값은 마운트 후에 읽습니다. */
export const cartLinesAtom = atomWithStorage<CartLine[]>("dessert-land.cart", [], storage);
/** 장바구니에서 주문하지 않기로 뺀 상품의 slug. 기본은 모두 주문에 넣습니다. */
export const cartExcludedAtom = atomWithStorage<string[]>(
  "dessert-land.cart-excluded",
  [],
  createJSONStorage<string[]>(() => localStorage),
);
/** 주문할 줄: 장바구니에서 뺀 상품을 제외합니다. */
export const selectedCartLinesAtom = atom((get) =>
  selectLines(get(cartLinesAtom), get(cartExcludedAtom)),
);
export const cartCountAtom = atom((get) => countItems(get(cartLinesAtom)));
export const cartOpenAtom = atom(false);
/** 장바구니 서랍이 열릴 때 설명으로 함께 읽는 메시지(방금 담은 상품). 서랍을 닫으면 비웁니다. */
export const cartAnnouncementAtom = atom("");
