import type { Metadata } from "next";

import { SITE_NAME, SITE_URL } from "@/shared/config";

import { DEFAULT_LOCALE, LOCALES } from "./routing";

// 빈 문자열("")이거나 "/"로 시작하는 문자열만 허용하는 타입입니다(예: "", "/shop").
type Path = "" | `/${string}`;

/** 검색 엔진에 언어별 주소와 대표 주소를 알립니다. */
export function localeAlternates(locale: string, path: Path = ""): Metadata["alternates"] {
  return {
    // 이 페이지의 대표(정식) 주소입니다. 같은 내용이 여러 주소로 잡히는 것을 막습니다.
    canonical: `${SITE_URL}/${locale}${path}`,
    languages: {
      // 모든 언어에 대해 ["ko", "https://.../ko/shop"] 같은 쌍을 만들고 객체로 합칩니다.
      ...Object.fromEntries(LOCALES.map((code) => [code, `${SITE_URL}/${code}${path}`])),
      // x-default: 어느 언어도 맞지 않는 사용자에게 보여 줄 기본 주소입니다.
      "x-default": `${SITE_URL}/${DEFAULT_LOCALE}${path}`,
    },
  };
}

/** 하위 페이지의 openGraph는 상위 값을 대체하므로 공통 값을 함께 넣습니다. */
export function siteOpenGraph(
  title: string,
  description?: string,
): NonNullable<Metadata["openGraph"]> {
  return {
    // 링크를 메신저·SNS에 붙였을 때 나오는 미리보기 카드 정보입니다.
    type: "website",
    siteName: SITE_NAME,
    title,
    description,
    // 미리보기 이미지와 그 크기(가로 1200 × 세로 630이 표준 비율입니다).
    images: [{ url: "/og-image.jpg", width: 1200, height: 630 }],
  };
}
