import type { Currency } from "@/entities/product";

/** Stripe는 최소 단위 정수로 금액을 받습니다. 원과 엔은 소수 단위가 없습니다. */
// 원(KRW)·엔(JPY)은 소수점 이하가 없어 그대로 정수로, 나머지는 100배 해 센트 같은 최소 단위로 보냅니다.
const ZERO_DECIMAL = new Set<Currency>(["KRW", "JPY"]);

export function toMinorUnits(amount: number, currency: Currency): number {
  return ZERO_DECIMAL.has(currency) ? Math.round(amount) : Math.round(amount * 100);
}

export function fromMinorUnits(minor: number, currency: Currency): number {
  return ZERO_DECIMAL.has(currency) ? minor : minor / 100;
}
