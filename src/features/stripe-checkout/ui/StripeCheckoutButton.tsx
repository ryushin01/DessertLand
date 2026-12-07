"use client";

import { useSetAtom } from "jotai";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { css } from "styled-system/css";

import type { CartLine } from "@/entities/cart";
import { addSavedOrder, updateSavedOrdersAtom } from "@/entities/order";
import { formatMoney, pricingFor } from "@/entities/product";
import { loadHttp } from "@/shared/api";
import { Button } from "@/shared/ui";

import type { OrderSource } from "../api/build-session";
import { isSessionId } from "../model/order-lookup";

const root = css({ display: "grid", gap: "16px" });
const messageBox = css({
  padding: "14px 16px",
  border: "2px solid {colors.strawberry}",
  borderRadius: "0",
  lineHeight: "1.5",
});

type Notice = "paymentError" | "amountChanged" | "canceled";

type StripeCheckoutButtonProps = {
  items: CartLine[];
  total: number;
  source: OrderSource;
  canceled: boolean;
  /** Stripe에 닿지 못하면(오프라인, 시간 초과, 키 오류 등) 부릅니다. 화면은 내장 테스트 결제로 바꿉니다. */
  onUnavailable?: () => void;
};

/** Stripe의 결제 화면으로 이동합니다. 카드와 배송 정보는 Stripe 화면에서만 입력합니다. */
export function StripeCheckoutButton({
  items,
  total,
  source,
  canceled,
  onUnavailable,
}: StripeCheckoutButtonProps) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const [notice, setNotice] = useState<Notice | null>(canceled ? "canceled" : null);
  const [pending, setPending] = useState(false);
  // state는 다시 그려질 때까지 값이 반영되지 않아 빠른 연속 클릭을 못 막으므로, 즉시 바뀌는 ref로 중복 요청을 막습니다.
  const pendingRef = useRef(false);
  // 주문 목록을 구독하지 않는 버튼이라, 저장소의 최신 목록 위에 더하는 갱신 atom을 씁니다.
  const updateSavedOrders = useSetAtom(updateSavedOrdersAtom);

  // Stripe 화면에서 브라우저 뒤로 가기로 돌아오면 이전 상태가 복원되므로 버튼을 다시 켭니다.
  useEffect(() => {
    // persisted가 true면 뒤로 가기로 복원된 페이지입니다(이때만 버튼을 되돌림).
    const reset = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      pendingRef.current = false;
      setPending(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const start = async () => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setNotice(null);
    try {
      const { http, keepResponse } = await loadHttp();
      // 502(Stripe 실패)·400 등도 본문의 status로 판단하므로, 상태 코드와 관계없이 본문을 읽습니다.
      const response = await http
        .url("/api/checkout-session")
        .json({
          items,
          locale,
          expectedTotal: total,
          source,
          pricing: pricingFor(),
        })
        .post()
        .res()
        .catch(keepResponse);
      const result = (await response.json()) as { status?: unknown; url?: unknown; id?: unknown };
      // 결제 창 주소는 https일 때만 엽니다. 응답이 어긋나도 엉뚱한 곳으로 보내지 않습니다.
      if (
        result.status === "created" &&
        typeof result.url === "string" &&
        result.url.startsWith("https://")
      ) {
        // 결제 뒤 완료 화면으로 돌아오지 못해도 다음 방문 때 결과를 반영하도록 세션 ID를 기억합니다.
        // 산 수량만큼만 장바구니에서 빼도록 결제할 상품 줄도 함께 남깁니다(배송 정보 같은 개인정보는 남기지 않음).
        if (isSessionId(result.id)) {
          const sessionId = result.id;
          updateSavedOrders((orders) =>
            addSavedOrder(orders, {
              kind: "stripe",
              sessionId,
              createdAt: Date.now(),
              source,
              settled: false,
              items,
            }),
          );
        }
        // Stripe가 호스팅하는 결제 화면으로 이동합니다(카드 정보는 이 사이트를 거치지 않음).
        window.location.assign(result.url);
        return;
      }
      if (onUnavailable && (result.status === "error" || result.status === "disabled")) {
        onUnavailable();
        return;
      }
      setNotice(result.status === "amount_mismatch" ? "amountChanged" : "paymentError");
    } catch {
      // 네트워크가 끊겼거나 응답을 읽지 못했습니다.
      if (onUnavailable) {
        onUnavailable();
        return;
      }
      setNotice("paymentError");
    }
    pendingRef.current = false;
    setPending(false);
  };

  return (
    <div className={root}>
      {notice ? (
        <p role="alert" className={messageBox}>
          {t(notice)}
        </p>
      ) : null}
      <Button onClick={start} disabled={pending} aria-busy={pending}>
        {pending ? t("stripeRedirecting") : t("stripePay", { amount: formatMoney(total, locale) })}
      </Button>
    </div>
  );
}
