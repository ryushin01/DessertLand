import { COUNTRY_NAMES } from "./country-names";

/** 데모용 고정 환율과 통화별 반올림 단위입니다. 실제 서비스에서는 서버 가격으로 바꿉니다. */
// 통화별 환율(1달러 기준), 반올림 단위(step), 배송비입니다. 반올림해야 ₩1,399 같은 어색한 값이 나오지 않습니다.
const CURRENCIES = {
  USD: { rate: 1, step: 0.5, shipping: 8 },
  KRW: { rate: 1400, step: 100, shipping: 3500 },
  JPY: { rate: 150, step: 10, shipping: 900 },
  CNY: { rate: 7.2, step: 1, shipping: 40 },
  EUR: { rate: 0.9, step: 0.5, shipping: 7 },
  TRY: { rate: 40, step: 5, shipping: 250 },
} as const;

export type Currency = keyof typeof CURRENCIES;

const LOCALE_CURRENCY: Record<string, Currency> = {
  ko: "KRW",
  en: "USD",
  ja: "JPY",
  zh: "CNY",
  fr: "EUR",
  it: "EUR",
  es: "EUR",
  de: "EUR",
  pt: "EUR",
  tr: "TRY",
};

export function currencyForLocale(locale: string): Currency {
  return LOCALE_CURRENCY[locale] ?? "USD";
}

export function priceInCurrency(priceUsd: number, currency: Currency): number {
  // 환율을 곱한 뒤 step 단위로 반올림합니다(예: 원화는 100원 단위).
  const { rate, step } = CURRENCIES[currency];
  return Math.round((priceUsd * rate) / step) * step;
}

export function shippingInCurrency(currency: Currency): number {
  return CURRENCIES[currency].shipping;
}

export function formatMoney(amount: number, locale: string): string {
  return formatCurrency(amount, currencyForLocale(locale), locale);
}

/** 정한 통화의 금액을 그 언어의 표기로 씁니다. 다른 언어 화면에서 한 주문의 금액을 보여 줄 때 씁니다. */
export function formatCurrency(amount: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    // 정수 금액은 소수점 없이(₩12,000), 아니면 둘째 자리까지(€4.50) 보여 줍니다.
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function formatProductPrice(priceUsd: number, locale: string): string {
  return formatMoney(priceInCurrency(priceUsd, currencyForLocale(locale)), locale);
}

/** 기원이 여러 나라에 걸치거나 다툼이 있는 디저트의 나라 코드. */
export const OTHER_COUNTRY = "XX";

const OTHER_LABELS: Record<string, string> = {
  ko: "기타",
  en: "Other",
  ja: "その他",
  zh: "其他",
  fr: "Autre",
  it: "Altro",
  es: "Otro",
  de: "Sonstige",
  pt: "Outro",
  tr: "Diğer",
};

/** 나라 이름. 서버와 브라우저가 같은 글자를 그리도록 런타임 Intl 대신 고정 표(country-names.ts)를 씁니다. */
export function countryName(code: string, locale: string): string {
  // 나라 코드가 "기타"이면 그 언어의 "기타"를, 아니면 고정 표에서 찾고 없으면 영어, 그것도 없으면 코드 그대로 돌려줍니다.
  if (code === OTHER_COUNTRY) return OTHER_LABELS[locale] ?? OTHER_LABELS.en!;
  return COUNTRY_NAMES[locale]?.[code] ?? COUNTRY_NAMES.en?.[code] ?? code;
}
