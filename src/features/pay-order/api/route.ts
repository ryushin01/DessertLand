import { NextResponse } from "next/server";

import { clientKey } from "@/shared/lib/rate-limit";
import { createSharedRateLimiter } from "@/shared/lib/rate-limit/index.server";

import { confirmPayment } from "./confirmPayment";

// 결과 종류를 HTTP 상태 코드로 바꾸는 표입니다(승인 200, 거절 402, 금액 불일치 409, 잘못된 요청 400).
const STATUS_CODES = { approved: 200, declined: 402, amount_mismatch: 409, invalid: 400 } as const;

// 한 곳에서 1분에 60번까지만 받습니다(남용 방지).
const limiter = createSharedRateLimiter("pay-order", 60, 60_000);

export async function POST(request: Request) {
  if (!(await limiter.take(clientKey(request.headers)))) {
    return NextResponse.json({ status: "invalid" }, { status: 429 });
  }
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    // 형식이 잘못된 본문은 아래 검증에서 거절합니다.
  }
  const result = confirmPayment(body);
  return NextResponse.json(result, { status: STATUS_CODES[result.status] });
}
