"use client";

import { hasLocale, useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { css } from "styled-system/css";

import {
  LOCALES,
  LOCALE_COUNTRY_NAMES,
  LOCALE_LABELS,
  Link,
  routing,
  usePathname,
  type Locale,
} from "@/shared/i18n";
import { Icon } from "@/shared/ui";

import { LocaleFlag } from "./LocaleFlag";

const root = css({ position: "relative" });
const summary = css({
  display: "flex",
  alignItems: "center",
  gap: "0.5em",
  minHeight: "44px",
  paddingInline: "0.7em",
  borderRadius: "0",
  cursor: "pointer",
  listStyle: "none",
  fontSize: "0.75rem",
  letterSpacing: "0.18em",
  _hover: { background: "rgba(255, 255, 255, 0.16)" },
  "&::-webkit-details-marker": { display: "none" },
});
const menu = css({
  position: "absolute",
  insetBlockStart: "calc(100% + 8px)",
  insetInlineEnd: 0,
  width: "max-content",
  minWidth: "180px",
  padding: "8px",
  borderRadius: "0",
  background: "cocoa.900",
  border: "1px solid {colors.cocoa.700}",
  boxShadow: "0 24px 60px rgba(0, 0, 0, 0.5)",
});
const item = css({
  display: "flex",
  alignItems: "center",
  gap: "0.75em",
  minHeight: "40px",
  paddingInline: "12px",
  borderRadius: "0",
  fontSize: "0.9rem",
  _hover: { background: "cocoa.800" },
  "&[aria-current=true]": { color: "caramel" },
});

const label = css({ flex: 1 });

export function LocaleSwitcher() {
  const t = useTranslations("nav");
  const current = useLocale();
  // next-intl이 주는 값은 일반 문자열이라, 지원 언어인지 확인해 Locale 타입으로 좁힙니다(as 단언 대신).
  const locale: Locale = hasLocale(LOCALES, current) ? current : routing.defaultLocale;
  const pathname = usePathname();
  const ref = useRef<HTMLDetailsElement>(null);
  // useSearchParams는 정적 페이지 전체를 동적으로 바꾸므로, 메뉴를 열 때 주소에서 읽습니다.
  // 언어를 바꿔도 현재 필터(쿼리)를 유지하려고 열 때 주소에서 읽어 둡니다.
  const [query, setQuery] = useState<Record<string, string>>({});

  useEffect(() => {
    // 메뉴가 열려 있을 때 Esc를 누르면 닫고 초점을 버튼으로 되돌리며, 바깥을 누르면 닫습니다.
    const close = (event: Event) => {
      const details = ref.current;
      if (!details?.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        details.open = false;
        details.querySelector("summary")?.focus();
        return;
      }
      if (event.target instanceof Node && !details.contains(event.target)) details.open = false;
    };
    const listeners = new AbortController();
    document.addEventListener("pointerdown", close, { signal: listeners.signal });
    document.addEventListener("keydown", close, { signal: listeners.signal });
    return () => listeners.abort();
  }, []);

  return (
    <details
      ref={ref}
      className={root}
      // 초점이 밖으로 나가면 닫아, 다시 열 때 항상 현재 주소를 읽게 합니다.
      // 일부 브라우저는 링크를 클릭할 때 relatedTarget이 비어 있으므로 그때는 닫지 않습니다.
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && !event.currentTarget.contains(next)) {
          event.currentTarget.open = false;
        }
      }}
      // 메뉴가 열릴 때마다 지금 주소의 쿼리를 읽습니다. 결제 취소 표시(canceled)는 언어를 바꿀 때 따라가지 않게 뺍니다.
      onToggle={(event) => {
        if (!event.currentTarget.open) return;
        const params = new URLSearchParams(window.location.search);
        params.delete("canceled");
        setQuery(Object.fromEntries(params));
      }}
    >
      <summary className={summary} aria-label={`${t("language")}: ${LOCALE_LABELS[locale]}`}>
        <Icon name="globe" />
        <span aria-hidden="true">{locale.toUpperCase()}</span>
      </summary>
      <ul className={menu}>
        {LOCALES.map((code) => (
          <li key={code}>
            <Link
              href={{ pathname, query }}
              locale={code}
              lang={code}
              hrefLang={code}
              // 10개 언어 링크를 미리 불러오지 않아 불필요한 요청을 줄입니다.
              prefetch={false}
              className={item}
              aria-current={code === locale ? "true" : undefined}
              // 보이는 나라 이름 뒤에 언어 이름을 붙여, 화면 낭독기에서도 언어를 바꾸는 링크임을 알립니다(KWCAG 6.5.3: 보이는 글자로 시작).
              aria-label={`${LOCALE_COUNTRY_NAMES[code]}, ${LOCALE_LABELS[code]}`}
            >
              <LocaleFlag locale={code} />
              <span className={label}>{LOCALE_COUNTRY_NAMES[code]}</span>
              {code === locale ? <Icon name="check" /> : null}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
