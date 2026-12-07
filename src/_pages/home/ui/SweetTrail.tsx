"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { css } from "styled-system/css";

import { PRODUCTS } from "@/entities/product";
import { Link } from "@/shared/i18n";
import { gsap } from "@/shared/lib/gsap";
import { MEDIA, useMediaQuery, useMotionEnabled } from "@/shared/lib/motion";
import { Icon, buttonRecipe } from "@/shared/ui";
import { RevealText } from "@/shared/ui/reveal-text";

const section = css({
  position: "relative",
  zIndex: 2,
  minHeight: "100svh",
  overflow: "clip",
  display: "grid",
  placeItems: "center",
  alignContent: "center",
  gap: "32px",
  padding: "96px 16px",
  background: "cocoa.950",
  textAlign: "center",
});
const title = css({
  position: "relative",
  zIndex: 2,
  fontFamily: "display",
  fontSize: "clamp(3rem, 10vw, 11rem)",
  lineHeight: "1",
  wordBreak: "var(--word-break)",
  mixBlendMode: "difference",
  pointerEvents: "none",
});
const cta = css({ position: "relative", zIndex: 3 });
/**
 * 사진들의 층. 사진마다 쌓임 순서(zIndex)를 계속 올려 새 사진을 위에 그리는데,
 * 이 층에서 쌓임 맥락을 새로 만들어(isolation) 그 순서가 제목(2)·버튼(3) 위로 새어 나가지 않게 합니다.
 */
const trailLayer = css({
  position: "absolute",
  inset: 0,
  zIndex: 1,
  isolation: "isolate",
  pointerEvents: "none",
});
const trailItem = css({
  position: "absolute",
  insetBlockStart: 0,
  insetInlineStart: 0,
  width: "clamp(140px, 17vw, 280px)",
  aspectRatio: "4 / 5",
  borderRadius: "0",
  overflow: "hidden",
  visibility: "hidden",
  zIndex: 1,
  pointerEvents: "none",
});
const trailImage = css({ objectFit: "cover" });

// 마우스 뒤로 피어오를 사진 12장을 미리 만들어 두고 돌려 씁니다(요소를 계속 새로 만들지 않아 가볍습니다).
const TRAIL = PRODUCTS.slice(0, 12);

function followPointer(layer: HTMLDivElement) {
  const root = layer.parentElement;
  if (!root) return;
  const items = Array.from(layer.querySelectorAll<HTMLElement>("[data-trail]"));
  let index = 0;
  let lastX = -999;
  let lastY = -999;
  const onMove = (event: PointerEvent) => {
    const rect = root.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    // 110px 이상 움직였을 때만 다음 사진을 띄워 사진이 너무 촘촘히 겹치지 않게 합니다.
    if (Math.hypot(x - lastX, y - lastY) < 110) return;
    const dx = x - lastX;
    lastX = x;
    lastY = y;
    // 사진을 순서대로 돌려 쓰고(나머지 연산), 위에서 index를 올리며 zIndex로 써 새 사진이 항상 위에 오게 합니다.
    const item = items[index % items.length];
    index += 1;
    if (!item) return;
    const { offsetWidth: width, offsetHeight: height } = item;
    // 같은 사진이 아직 움직이는 중이면 그 애니메이션을 끊고 새로 시작합니다.
    gsap.killTweensOf(item);
    gsap
      .timeline()
      .set(item, {
        autoAlpha: 1,
        x: x - width / 2,
        y: y - height / 2,
        scale: 0.4,
        // 마우스가 움직인 방향·속도에 따라 사진을 -14°~14° 기울입니다.
        rotation: gsap.utils.clamp(-14, 14, dx * 0.12),
        zIndex: index,
      })
      .to(item, { scale: 1, duration: 0.6, ease: "expo.out" })
      .to(item, { autoAlpha: 0, scale: 0.8, y: `+=70`, duration: 0.6, ease: "power2.in" }, 0.55);
  };
  const listeners = new AbortController();
  root.addEventListener("pointermove", onMove, { signal: listeners.signal });
  return () => {
    listeners.abort();
    gsap.killTweensOf(items);
  };
}

/** 마우스가 지나간 자리에 디저트 사진이 피어올랐다 사라집니다. */
export function SweetTrail() {
  const t = useTranslations("trail");
  const motion = useMotionEnabled();
  const fine = useMediaQuery(MEDIA.finePointer);
  // 마우스가 있고 움직임이 켜진 환경에서만 사진 층을 그립니다.
  const enabled = motion && fine;

  return (
    <section id="trail" className={section}>
      {enabled ? (
        <div ref={followPointer} data-trail-layer aria-hidden="true" className={trailLayer}>
          {TRAIL.map((product) => (
            <div key={product.slug} data-trail className={trailItem}>
              <Image
                unoptimized
                src={product.image.src}
                alt=""
                fill
                sizes="280px"
                className={trailImage}
              />
            </div>
          ))}
        </div>
      ) : null}
      <RevealText as="h2" text={t("title")} className={title} />
      <Link href="/shop" className={`${buttonRecipe()} ${cta}`} data-magnetic>
        {t("cta")}
        <Icon name="arrow-right" />
      </Link>
    </section>
  );
}
