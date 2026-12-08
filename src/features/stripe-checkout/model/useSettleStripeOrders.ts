"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";

import {
  pendingStripeOrders,
  savedOrdersAtom,
  settleStripeOrdersAtom,
  type SettledStripeOrder,
} from "@/entities/order";

import { lookupOrders } from "../api/lookupOrders";
import { isSettledState } from "./order-lookup";
import { readStorage, writeStorage } from "@/shared/lib/storage";

/** 같은 탭에서 너무 자주 묻지 않도록, 결과가 아직 없는 주문은 이 간격이 지나야 다시 묻습니다. */
export const RECHECK_MS = 10 * 60 * 1000;
const CHECKED_KEY = "dessert-land.orders-checked";

/** 마지막으로 물은 뒤 다시 물을 수 있을 때까지 남은 시간(밀리초). 0이면 바로 물어도 됩니다. */
function recheckDelay(now: number): number {
  // 탭 단위(sessionStorage)로 마지막 확인 시각을 기억해 새로고침해도 너무 자주 묻지 않습니다.
  const checked = Number(readStorage(CHECKED_KEY, "session") ?? 0);
  return Math.max(0, RECHECK_MS - (now - checked));
}

function markChecked(now: number): void {
  writeStorage(CHECKED_KEY, String(now), "session");
}

/**
 * Stripe에서 결제를 마친 뒤 완료 화면으로 돌아오지 못한 주문(창을 닫음, 네트워크 끊김 등)을
 * 다음 방문 때 확인해, 산 수량만큼 장바구니에서 빼고 주문을 반영됨으로 표시합니다(settleStripeOrdersAtom).
 * 만료되었거나 이 사이트 세션이 아니면 반영할 것이 없으므로 반영됨으로만 표시합니다.
 * 결제 중(open)이거나 잠시 조회하지 못한(unavailable) 주문은 재확인 간격이 지나면 다시 묻습니다.
 */
export function useSettleStripeOrders(): void {
  const orders = useAtomValue(savedOrdersAtom);
  const settle = useSetAtom(settleStripeOrdersAtom);
  // 지금 묻고 있는 주문. 결과가 정해지지 않으면 다시 물을 수 있게 뺍니다.
  const requested = useRef(new Set<string>());
  // 재확인 간격이 지나면 늘려 이 효과를 다시 돌립니다.
  const [round, setRound] = useState(0);

  useEffect(() => {
    const now = Date.now();
    const pending = pendingStripeOrders(orders, now).filter(
      (order) => !requested.current.has(order.sessionId),
    );
    if (pending.length === 0) return;

    let retry: ReturnType<typeof setTimeout> | undefined;
    const delay = recheckDelay(now);
    // 아직 재확인 간격이 안 지났다면 지금은 묻지 않고, 남은 시간만큼 기다렸다가 이 효과를 다시 돌립니다.
    if (delay > 0) {
      retry = setTimeout(() => setRound((value) => value + 1), delay);
      return () => clearTimeout(retry);
    }

    for (const order of pending) requested.current.add(order.sessionId);
    markChecked(now);

    void lookupOrders(pending.map((order) => order.sessionId)).then((results) => {
      const settled: SettledStripeOrder[] = [];
      for (const order of pending) {
        const result = results?.find((item) => item.sessionId === order.sessionId);
        // 결과가 아직 정해지지 않았거나(결제 중·조회 실패) 응답이 없으면 나중에 다시 물을 수 있게 "요청 중" 표시를 지웁니다.
        if (!result || !isSettledState(result.state)) {
          requested.current.delete(order.sessionId);
          continue;
        }
        settled.push({
          sessionId: order.sessionId,
          paid: result.state === "paid",
          purchased: result.purchased ?? [],
        });
      }
      if (settled.length > 0) settle(settled);
      if (settled.length < pending.length) {
        retry = setTimeout(() => setRound((value) => value + 1), RECHECK_MS);
      }
    });

    return () => {
      if (retry) clearTimeout(retry);
    };
  }, [orders, round, settle]);
}
