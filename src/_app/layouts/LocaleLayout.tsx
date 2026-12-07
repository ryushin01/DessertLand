import "@/_app/styles/global.css";
// 한국어 제목·본문: HS봄바람체 2.0 중 화면에 쓰는 글자만 담은 파일(pnpm fonts로 만듦). 한글이 없는 언어에서는 받지 않습니다.
import "@/_app/styles/fonts/hs-bombaram.css";

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";
import { css } from "styled-system/css";

import { AppProviders } from "@/_app/state/AppProviders";
import { OrderSync } from "@/_app/state/OrderSync";
import { DeferredMotion } from "@/_app/motion/DeferredMotion";
import { MotionAttribute } from "@/_app/motion/MotionAttribute";
import { RestFonts } from "@/_app/layouts/RestFonts";
import { SITE_NAME, SITE_URL } from "@/shared/config";
import { LOCALES, routing } from "@/shared/i18n";
import { pickClientMessages } from "@/shared/i18n/index.server";
import { Grain } from "@/shared/ui";
import { CartDrawer } from "@/widgets/cart-drawer";
import { SiteFooter } from "@/widgets/site-footer";
import { SiteHeader } from "@/widgets/site-header";

// 영문·숫자는 제목과 본문 모두 Gilda Display(굵기 400 하나, SIL OFL 1.1, 라이선스는 같은 폴더 OFL.txt).
// 기본 라틴과 확장 라틴(튀르키예어 ğ·ş 등) 파일 둘을 저장소에 두고, 글자 범위(unicode-range)를 나눠 필요한 쪽만 받습니다.
// 빌드와 화면 모두 외부 글꼴 서버 없이 next/font/local로 씁니다.
// unicode-range 선언으로 글자 범위를 나눠, 문서에 그 범위의 글자가 있을 때만 해당 글꼴 파일을 받습니다. adjustFontFallback: false는 대체 글꼴 크기 보정을 끄는 설정입니다.
const gildaLatin = localFont({
  src: "../styles/fonts/gilda-display/gilda-display-latin-400-normal.woff2",
  weight: "400",
  display: "swap",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});
const gildaLatinExt = localFont({
  src: "../styles/fonts/gilda-display/gilda-display-latin-ext-400-normal.woff2",
  weight: "400",
  display: "swap",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
    },
  ],
});

// next/font로 함께 선언하면 모든 언어에 CSS가 붙어 렌더링을 막으므로, 그 언어의 글꼴만 따로 받습니다.
// 한국어는 제목·본문 모두 HS봄바람체 2.0(굵기 400 하나). 별도 파일(hs-bombaram.css)이고,
// 일본어는 장식 명조 Kaisei Decol(제목)과 둥근 Zen Maru Gothic(본문), 중국어는 Noto Sans·Serif SC입니다.
// 일본어·중국어 글꼴은 외부 글꼴 서버 대신 설치 때(prepare) Fontsource 패키지에서 public/fonts/cjk로 복사한 파일을 씁니다
// (scripts/copy-cjk-fonts.mjs). 그래서 오프라인에서도 같은 글꼴로 보입니다.
type CjkFonts = { sans: string; serif: string };
// 언어별로 쓸 한중일 글꼴 이름입니다. 그 밖의 언어는 라틴 글꼴만 씁니다.
const CJK_FONTS: Record<string, CjkFonts> = {
  ko: { sans: "HS Bombaram", serif: "HS Bombaram" },
  ja: { sans: "Zen Maru Gothic", serif: "Kaisei Decol" },
  zh: { sans: "Noto Sans SC", serif: "Noto Serif SC" },
};

const skipLink = css({
  position: "fixed",
  insetBlockStart: "8px",
  insetInlineStart: "8px",
  zIndex: 100,
  padding: "12px 18px",
  borderRadius: "0",
  background: "cream",
  color: "cocoa.950",
  // 평소에는 화면 위로 숨겨 두고(_focusVisible) 키보드 초점이 오면 내려와 보이는 "본문 바로가기" 링크입니다.
  transform: "translateY(-200%)",
  _focusVisible: { transform: "translateY(0)" },
});

type LocaleLayoutProps = { children: ReactNode; params: Promise<{ locale: string }> };

export const viewport: Viewport = { themeColor: "#00020e" };

// 빌드할 때 모든 언어의 페이지를 미리 만들도록 언어 목록을 알려 줍니다(정적 생성).
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleLayoutProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: `Dessert Land — ${t("title")}`,
    description: t("description"),
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      ],
      apple: "/apple-touch-icon.png",
    },
    applicationName: "Dessert Land",
    metadataBase: new URL(SITE_URL),
    // 제목과 설명을 여기 두면 하위 페이지의 공유 미리보기에도 사이트 소개가 나옵니다.
    openGraph: { type: "website", siteName: SITE_NAME, images: ["/og-image.jpg"] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  // 지원하지 않는 언어 주소(/xx)는 404로 보냅니다.
  if (!hasLocale(routing.locales, locale)) notFound();
  // 이 요청의 언어를 next-intl에 알려, 페이지를 정적으로 만들 수 있게 합니다.
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "nav" });
  // 클라이언트에는 쓰는 메시지만 넘깁니다(상품 설명·서버 전용 묶음 제외).
  // 번역 전체가 아니라 클라이언트가 쓰는 것만 보내 브라우저로 내려가는 양을 줄입니다.
  const messages = pickClientMessages(await getMessages());
  const cjk = CJK_FONTS[locale];

  return (
    <html
      lang={locale}
      data-motion="on"
      style={
        {
          // 글꼴 이름을 CSS 변수로 html에 심어 두면, 스타일 쪽에서 var(--font-latin)으로 가져다 쓸 수 있습니다.
          "--font-latin": `${gildaLatin.style.fontFamily}, ${gildaLatinExt.style.fontFamily}`,
          ...(cjk
            ? { "--font-cjk-sans": `"${cjk.sans}"`, "--font-cjk-serif": `"${cjk.serif}"` }
            : {}),
        } as CSSProperties
      }
    >
      <head>
        {cjk && locale !== "ko" ? (
          <link rel="stylesheet" href={`/fonts/cjk/${locale}.css`} />
        ) : null}
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <AppProviders>
            <a href="#main" className={skipLink}>
              {t("skip")}
            </a>
            <MotionAttribute />
            <OrderSync />
            <DeferredMotion />
            <SiteHeader />
            <main id="main" tabIndex={-1}>
              {children}
            </main>
            <SiteFooter />
            <CartDrawer />
            <Grain />
          </AppProviders>
        </NextIntlClientProvider>
        {locale === "ko" ? <RestFonts href="/fonts/hs-bombaram-rest.css" /> : null}
      </body>
    </html>
  );
}
