"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef, type FocusEvent } from "react";
import { css } from "styled-system/css";

import { countryName, formatProductPrice, useProductName } from "@/entities/product";
import { Link } from "@/shared/i18n";
import { ScrollTrigger, gsap, useGsap } from "@/shared/lib/gsap";
import { scrollToY, useMediaQuery, useMotionEnabled } from "@/shared/lib/motion";

import type { WorldStop } from "../lib/world-stops";

const wrapper = css({ position: "relative", zIndex: 2, background: "cocoa.950" });
const stage = css({
  paddingBlock: "80px",
  "&[data-horizontal=true]": {
    position: "sticky",
    insetBlockStart: 0,
    height: "100svh",
    overflow: "clip",
    paddingBlock: 0,
    display: "flex",
    alignItems: "center",
  },
});
const track = css({
  display: "grid",
  gap: "32px",
  paddingInline: { base: "16px", md: "56px" },
  gridTemplateColumns: { base: "1fr", sm: "1fr 1fr" },
  "&[data-horizontal=true]": {
    display: "flex",
    width: "max-content",
    alignItems: "center",
    gap: "4vw",
  },
});
const intro = css({
  gridColumn: { sm: "1 / -1" },
  "&[data-horizontal=true]": { width: "44vw", flexShrink: 0 },
});
const introTitle = css({
  fontFamily: "display",
  fontSize: "clamp(3rem, 7.6vw, 8rem)",
  lineHeight: "0.98",
  wordBreak: "var(--word-break)",
  marginBlockEnd: "20px",
});
const list = css({ display: "contents" });
const card = css({
  "&[data-horizontal=true]": {
    width: "min(27vw, 46vh)",
    flexShrink: 0,
    "&:nth-child(even)": { transform: "translateY(7vh)" },
    "&:nth-child(odd)": { transform: "translateY(-5vh)" },
  },
});
const cardLink = css({
  display: "block",
  _hover: { "& [data-photo]": { transform: "scale(1.08)" } },
});
const photoFrame = css({
  position: "relative",
  aspectRatio: "4 / 5",
  overflow: "hidden",
  borderRadius: "0",
});
const photo = css({ objectFit: "cover", transition: "transform 1s {easings.silk}" });
const meta = css({
  display: "flex",
  justifyContent: "space-between",
  gap: "12px",
  marginBlockStart: "12px",
  fontSize: "0.82rem",
  color: "muted",
});
const name = css({
  fontFamily: "display",
  fontSize: "clamp(1.6rem, 2.6vw, 2.6rem)",
  lineHeight: "1.1",
  marginBlockStart: "4px",
});

/** 세로 스크롤을 가로 이동으로 바꾸는 국가별 디저트 여행입니다. */
export function WorldTour({ stops }: { stops: WorldStop[] }) {
  const t = useTranslations("world");
  const productName = useProductName();
  const tShop = useTranslations("shop");
  const locale = useLocale();
  const ref = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const motion = useMotionEnabled();
  const large = useMediaQuery("(min-width: 900px)");
  // 움직임이 켜져 있고 화면이 넓을 때만 가로 스크롤 연출을 씁니다. 그 외에는 평범한 세로 목록입니다.
  const horizontal = motion && large;

  useGsap(
    ref,
    ({ root, select }) => {
      const trackEl = trackRef.current;
      if (!trackEl) return;
      // 가로로 이동해야 하는 전체 거리(트랙 폭 − 화면 폭)입니다. 화면 크기가 바뀌면 다시 계산합니다.
      const distance = () => trackEl.scrollWidth - window.innerWidth;
      const setHeight = () => {
        // 세로 스크롤 길이를 "가로 이동 거리 + 화면 높이"로 맞춰, 세로로 스크롤한 만큼 가로로 움직이게 합니다.
        root.style.height = `${distance() + window.innerHeight}px`;
      };
      setHeight();
      const tween = gsap.to(trackEl, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          // 창 크기가 바뀌어 새로고침될 때 위의 함수형 값(x, 높이)을 다시 계산하게 합니다.
          invalidateOnRefresh: true,
          onRefreshInit: setHeight,
        },
      });
      triggerRef.current = tween.scrollTrigger ?? null;
      for (const image of select("[data-photo]")) {
        gsap.fromTo(
          image,
          { xPercent: -8, scale: 1.2 },
          {
            xPercent: 8,
            ease: "none",
            scrollTrigger: {
              trigger: image.parentElement,
              // 사진 시차의 기준을 "세로 스크롤"이 아니라 "가로로 움직이는 트랙"으로 삼습니다.
              containerAnimation: tween,
              start: "left right",
              end: "right left",
              scrub: true,
            },
          },
        );
      }
      return () => {
        root.style.height = "";
        triggerRef.current = null;
      };
    },
    horizontal,
  );

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    // 가로로 밀려 있는 카드에 초점이 오면 해당 위치까지 스크롤합니다.
    const trigger = triggerRef.current;
    const trackEl = trackRef.current;
    if (!trigger || !trackEl) return;
    const li = event.target.closest("li");
    if (!li) return;
    const distance = trackEl.scrollWidth - window.innerWidth;
    // 초점 받은 카드가 화면 왼쪽 30% 지점에 오도록 가로 이동량을 구하고, 0~전체 거리 범위로 제한합니다.
    const target = Math.min(distance, Math.max(0, li.offsetLeft - window.innerWidth * 0.3));
    // 가로 이동량을 그에 해당하는 세로 스크롤 위치로 바꿔 이동합니다.
    scrollToY(trigger.start + (target / distance) * (trigger.end - trigger.start));
  };

  return (
    <section ref={ref} id="world" className={wrapper} onFocus={onFocus}>
      <div className={stage} data-horizontal={horizontal}>
        <div ref={trackRef} className={track} data-horizontal={horizontal}>
          <div className={intro} data-horizontal={horizontal}>
            <h2 className={introTitle}>{t("title")}</h2>
            <p>{t("lede")}</p>
          </div>
          <ul className={list}>
            {stops.map((product) => (
              <li key={product.slug} className={card} data-horizontal={horizontal}>
                <Link
                  href={`/shop/${product.slug}`}
                  className={cardLink}
                  data-cursor={tShop("view")}
                >
                  <span className={photoFrame} style={{ display: "block" }}>
                    <Image
                      unoptimized
                      data-photo
                      src={product.image.src}
                      alt=""
                      fill
                      sizes="(min-width: 900px) 27vw, (min-width: 640px) 50vw, 100vw"
                      className={photo}
                    />
                  </span>
                  <span className={meta}>
                    <span>{countryName(product.country, locale)}</span>
                    <span lang="en">{product.coordinates}</span>
                  </span>
                  <span className={name} style={{ display: "block" }}>
                    {productName(product.slug)}
                  </span>
                  <span>{formatProductPrice(product.priceUsd, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
