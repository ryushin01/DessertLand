import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { clientKey } from "@/shared/lib/rate-limit";
import { createSharedRateLimiter } from "@/shared/lib/rate-limit/index.server";

import { buildSessionParams, isSessionRequest } from "./build-session";
import { getStripeTestClient } from "./stripe.server";

const limiter = createSharedRateLimiter("stripe-checkout", 20, 60_000);

export async function POST(request: NextRequest) {
  // Stripe 테스트 키가 없으면 503으로 답하고, 화면은 내장 테스트 결제로 바꿉니다.
  const stripe = getStripeTestClient();
  if (!stripe) return NextResponse.json({ status: "disabled" }, { status: 503 });
  if (!(await limiter.take(clientKey(request.headers)))) {
    return NextResponse.json({ status: "limited" }, { status: 429 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (!isSessionRequest(body)) return NextResponse.json({ status: "invalid" }, { status: 400 });

  const tProducts = await getTranslations({ locale: body.locale, namespace: "products" });
  const tCart = await getTranslations({ locale: body.locale, namespace: "cart" });
  const params = buildSessionParams({
    request: body,
    origin: request.nextUrl.origin,
    productName: (slug) => tProducts(`${slug}.name` as Parameters<typeof tProducts>[0]) as string,
    shippingName: tCart("shipping"),
  });
  if (!params) return NextResponse.json({ status: "amount_mismatch" }, { status: 409 });

  try {
    const session = await stripe.checkout.sessions.create(params);
    // id: 브라우저가 이 주문을 기억했다가, 결제 뒤 돌아오지 않아도 결과를 장바구니에 반영합니다.
    return NextResponse.json({ status: "created", url: session.url, id: session.id });
  } catch (error) {
    console.error("Stripe 결제 세션 생성 실패", error instanceof Error ? error.message : error);
    return NextResponse.json({ status: "error" }, { status: 502 });
  }
}
