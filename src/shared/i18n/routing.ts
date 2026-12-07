// next-intl의 언어 라우팅 설정을 만드는 함수입니다.
import { defineRouting } from "next-intl/routing";

// 지원하는 10개 언어 코드입니다. `as const`는 "이 목록 그대로 고정"이라는 뜻이라 각 값이 글자 그대로의 타입이 됩니다.
export const LOCALES = ["ko", "en", "ja", "zh", "fr", "it", "es", "de", "pt", "tr"] as const;
// LOCALES 안에 든 값들 중 하나라는 타입입니다("ko" | "en" | ...). 목록을 고치면 타입도 따라 바뀝니다.
export type Locale = (typeof LOCALES)[number];
// 주소에 언어가 없을 때 쓰는 기본 언어입니다.
export const DEFAULT_LOCALE: Locale = "ko";

/** 언어 선택 메뉴에 각 언어의 자기 이름으로 표시합니다. */
// Record<Locale, string>: 모든 언어 코드가 빠짐없이 키로 있어야 한다는 약속입니다(하나라도 빠지면 타입 오류).
export const LOCALE_LABELS: Record<Locale, string> = {
  ko: "한국어",
  en: "English",
  ja: "日本語",
  zh: "简体中文",
  fr: "Français",
  it: "Italiano",
  es: "Español",
  de: "Deutsch",
  pt: "Português",
  tr: "Türkçe",
};

/**
 * 언어 메뉴에 붙이는 국기의 나라(ISO 3166-1). 언어와 나라가 1:1은 아니므로 이렇게 골랐습니다.
 * 영어는 번역이 미국식 표기라 미국, 포르투갈어는 카탈로그의 포르투갈 디저트에 맞춰 포르투갈입니다.
 */
// satisfies: 모든 언어가 들어 있는지 검사하되, 값의 정확한 글자 타입("KR" 등)은 그대로 보존합니다.
export const LOCALE_COUNTRIES = {
  ko: "KR",
  en: "US",
  ja: "JP",
  zh: "CN",
  fr: "FR",
  it: "IT",
  es: "ES",
  de: "DE",
  pt: "PT",
  tr: "TR",
} as const satisfies Record<Locale, string>;

/** 언어 메뉴에 국기와 함께 쓰는 나라 이름. 각 나라의 말로 적습니다. */
export const LOCALE_COUNTRY_NAMES: Record<Locale, string> = {
  ko: "대한민국",
  en: "United States",
  ja: "日本",
  zh: "中国",
  fr: "France",
  it: "Italia",
  es: "España",
  de: "Deutschland",
  pt: "Portugal",
  tr: "Türkiye",
};

// 언어 라우팅 설정입니다. 내보낸 routing을 navigation·request 등 여러 곳이 함께 씁니다.
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  // "always": 기본 언어라도 항상 주소 앞에 언어를 붙입니다(/ko/shop).
  localePrefix: "always",
});
