"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { css } from "styled-system/css";

import { MAX_QUANTITY } from "@/entities/cart";
import {
  applyOverride,
  countryName,
  formatProductPrice,
  useCatalogOverrides,
  useProductName,
  type Product,
} from "@/entities/product";
import { AddToCartButton } from "@/features/add-to-cart";
import { BuyNowLink } from "@/features/buy-now";
import { Link } from "@/shared/i18n";
import { gsap, useGsap } from "@/shared/lib/gsap";
import { MEDIA, useMediaQuery, useMotionEnabled } from "@/shared/lib/motion";
import { Icon, QuantityStepper, SectionHeading } from "@/shared/ui";
import { RevealText } from "@/shared/ui/reveal-text";

const root = css({ position: "relative", overflow: "clip", minHeight: "100svh" });
const backdrop = css({
  position: "absolute",
  inset: "-10%",
  filter: "blur(30px) brightness(0.36) saturate(1.3)",
});
const cover = css({ objectFit: "cover" });
const layout = css({
  position: "relative",
  display: "grid",
  gridTemplateColumns: { base: "1fr", lg: "minmax(0, 6fr) minmax(0, 6fr)" },
  gap: { base: "28px", lg: "5vw" },
  alignItems: "center",
  minHeight: "100svh",
  paddingBlock: { base: "88px 48px", lg: "96px 48px" },
  paddingInline: { base: "16px", md: "56px" },
});
const tiltHost = css({ perspective: "1100px" });
const frame = css({
  position: "relative",
  aspectRatio: { base: "4 / 3", lg: "4 / 5" },
  maxHeight: "78vh",
  width: "100%",
  overflow: "hidden",
  borderRadius: "0",
  boxShadow: "0 50px 110px rgba(0, 0, 0, 0.55)",
  transformStyle: "preserve-3d",
  willChange: "transform",
});
const shine = css({
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  mixBlendMode: "soft-light",
  background:
    "radial-gradient(40% 40% at var(--shine-x, 50%) var(--shine-y, 40%), rgba(255, 255, 255, 0.9), transparent 70%)",
});
const info = css({ display: "grid", gap: "22px" });
const back = css({
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  minHeight: "44px",
  fontSize: "0.9rem",
  textDecoration: "underline",
  textUnderlineOffset: "4px",
  "& i": { transform: "scaleX(-1)" },
});
const title = css({
  fontFamily: "display",
  fontSize: "clamp(2.2rem, 4.6vw, 4.8rem)",
  fontWeight: "200",
  lineHeight: "1.05",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  wordBreak: "var(--word-break)",
});
const description = css({
  fontSize: "1.1rem",
  lineHeight: "1.6",
  maxWidth: "36rem",
  wordBreak: "var(--word-break)",
});
const specs = css({
  display: "grid",
  gridTemplateColumns: "auto 1fr",
  gap: "8px 24px",
  fontSize: "0.95rem",
  "& dt": { color: "muted" },
});
const price = css({ fontSize: "1.9rem" });
const buy = css({ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" });
const notice = css({ fontSize: "0.82rem", color: "muted" });
const listPrice = css({ color: "muted", fontSize: "0.7em" });

type ProductDetailProps = {
  product: Product;
  /** 상품 설명. 모든 화면에 설명을 싣지 않도록 서버에서 번역해 넘깁니다. */
  description: string;
};

export function ProductDetail({
  product: original,
  description: originalDescription,
}: ProductDetailProps) {
  const t = useTranslations("product");
  const productName = useProductName();
  const locale = useLocale();
  // 공개 데모: 어드민이 고친 이름·설명·가격·할인·재고·숨김을 반영합니다(데모가 꺼지면 원래 상품 그대로).
  const override = useCatalogOverrides()[original.slug];
  const product = applyOverride(original, override);
  // 어드민이 숨긴 상품은 "판매하지 않음", 재고 0이면 "품절", 아니면 null(구매 가능)입니다.
  const unavailable = override?.hidden ? "unavailable" : product.soldOut ? "soldOut" : null;
  // 설명은 클라이언트 메시지에 싣지 않아(용량) 서버가 넘긴 원래 설명이 기본값입니다.
  // 설명 우선순위: 어드민이 이 언어로 고친 설명 → 서버가 번역해 넘긴 원래 설명.
  const descriptionText = override?.description?.[locale] || originalDescription;
  const tAllergens = useTranslations("allergens");
  const [quantity, setQuantity] = useState(1);
  const ref = useRef<HTMLElement>(null);
  const motion = useMotionEnabled();
  const fine = useMediaQuery(MEDIA.finePointer);

  useGsap(
    ref,
    ({ select }) => {
      const [frameEl] = select("[data-frame]");
      if (!frameEl) return;
      // 사진 액자가 아래에서 위로 펼쳐지는 등장 효과입니다.
      gsap.from(frameEl, { clipPath: "inset(100% 0 0 0)", duration: 1.4, ease: "expo.out" });
      gsap.from(select("[data-rise]"), {
        y: 28,
        opacity: 0,
        duration: 1,
        stagger: 0.07,
        ease: "expo.out",
        delay: 0.25,
      });
      // 마우스가 없는 기기(터치)는 아래의 기울이기 효과를 건너뜁니다.
      if (!fine) return;
      const rotY = gsap.quickTo(frameEl, "rotationY", { duration: 0.8, ease: "power3" });
      const rotX = gsap.quickTo(frameEl, "rotationX", { duration: 0.8, ease: "power3" });
      const onMove = (event: PointerEvent) => {
        const rect = frameEl.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = (event.clientY - rect.top) / rect.height;
        // 마우스 위치에 따라 사진 액자를 최대 14°·10° 기울이는 3D 효과입니다. clamp는 값이 -1~1을 넘지 않게 합니다.
        rotY(gsap.utils.clamp(-1, 1, nx - 0.5) * 14);
        rotX(gsap.utils.clamp(-1, 1, 0.5 - ny) * 10);
        // 마우스 위치를 CSS 변수로 넘겨 빛 반사(shine)가 마우스를 따라오게 합니다.
        frameEl.style.setProperty("--shine-x", `${nx * 100}%`);
        frameEl.style.setProperty("--shine-y", `${ny * 100}%`);
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => window.removeEventListener("pointermove", onMove);
    },
    motion,
    fine,
  );

  const name = productName(product.slug);

  return (
    <section ref={ref} className={root}>
      <div aria-hidden="true" className={backdrop}>
        <Image
          unoptimized
          src={product.image.src}
          alt=""
          fill
          sizes="20vw"
          quality={40}
          className={cover}
        />
      </div>
      <div className={layout}>
        <div className={tiltHost}>
          <div data-frame className={frame}>
            <Image
              unoptimized
              src={product.image.src}
              alt={name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className={cover}
            />
            <div aria-hidden="true" className={shine} />
          </div>
        </div>
        <div className={info}>
          <Link href="/shop" className={back} data-rise>
            <Icon name="arrow-right" />
            {t("back")}
          </Link>
          <SectionHeading index={3} line="contained">
            <RevealText as="h1" text={name} className={title} immediate />
          </SectionHeading>
          <p className={description} data-rise>
            {descriptionText}
          </p>
          <dl className={specs} data-rise>
            <dt>{t("origin")}</dt>
            <dd>{countryName(product.country, locale)}</dd>
            <dt>{t("weight")}</dt>
            <dd>
              {new Intl.NumberFormat(locale, { style: "unit", unit: "gram" }).format(
                product.weightGrams,
              )}
            </dd>
            <dt>{t("allergens")}</dt>
            <dd>
              {product.allergens.length > 0
                ? product.allergens.map((item) => tAllergens(item)).join(", ")
                : tAllergens("none")}
            </dd>
          </dl>
          <p className={price} data-rise>
            {product.listPriceUsd ? (
              <del className={listPrice}>{formatProductPrice(product.listPriceUsd, locale)}</del>
            ) : null}{" "}
            {formatProductPrice(product.priceUsd, locale)}
          </p>
          {unavailable ? (
            <p role="status" className={price}>
              {t(unavailable)}
            </p>
          ) : (
            <div className={buy} data-rise>
              <QuantityStepper
                value={quantity}
                max={MAX_QUANTITY}
                onChange={setQuantity}
                label={t("quantity")}
                decreaseLabel={t("decrease")}
                increaseLabel={t("increase")}
              />
              <AddToCartButton slug={product.slug} quantity={quantity}>
                {t("add")}
              </AddToCartButton>
              <BuyNowLink slug={product.slug} quantity={quantity}>
                {t("buyNow")}
              </BuyNowLink>
            </div>
          )}
          <p className={notice} data-rise>
            {t("notice")}
          </p>
        </div>
      </div>
    </section>
  );
}
