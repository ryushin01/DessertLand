import type { MetadataRoute } from "next";

import { CATEGORIES, PRODUCTS } from "@/entities/product";
import { SITE_URL } from "@/shared/config";
import { LOCALES, localeAlternates } from "@/shared/i18n";

// 사이트맵에 넣을 모든 경로(홈·목록·분류·상품)를 한 번 만들고, 아래에서 언어마다 주소를 펼칩니다.
const PATHS = [
  "",
  "/shop",
  ...CATEGORIES.map((category) => `/shop/category/${category}`),
  ...PRODUCTS.map(({ slug }) => `/shop/${slug}`),
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${SITE_URL}/${locale}${path}`,
      alternates: {
        languages: localeAlternates(locale, path as "" | `/${string}`)?.languages as Record<
          string,
          string
        >,
      },
    })),
  );
}
