"use client";

import { useAtom, useSetAtom } from "jotai";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { css } from "styled-system/css";

import {
  MAX_QUANTITY,
  cartAnnouncementAtom,
  cartExcludedAtom,
  cartLinesAtom,
  cartOpenAtom,
  removeLine,
  setLineQuantity,
} from "@/entities/cart";
import { formatMoney, useProductName } from "@/entities/product";
import { useCartSummary } from "@/features/cart-summary";
import { Link } from "@/shared/i18n";
import { getLenis } from "@/shared/lib/motion";
import { Icon, QuantityStepper, buttonRecipe } from "@/shared/ui";

// 서랍은 네이티브 <dialog>입니다. 오른쪽 끝에 붙여 화면 전체 높이로 열고, 열릴 때(open) 옆에서 밀려 들어옵니다.
const dialog = css({
  position: "fixed",
  insetBlock: 0,
  insetInlineStart: "auto",
  insetInlineEnd: 0,
  margin: 0,
  width: "min(480px, 100vw)",
  maxWidth: "100vw",
  height: "100dvh",
  maxHeight: "100dvh",
  background: "cocoa.900",
  color: "cream",
  "&::backdrop": { background: "rgba(0, 2, 14, 0.65)", backdropFilter: "blur(6px)" },
  "&[open]": {
    animation: "drawerIn 0.5s {easings.silk}",
    display: "flex",
    flexDirection: "column",
  },
});
const head = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "16px 20px",
  borderBlockEnd: "1px solid {colors.cocoa.700}",
});
const title = css({ fontFamily: "display", fontSize: "2rem" });
const iconButton = css({
  display: "grid",
  placeItems: "center",
  width: "44px",
  height: "44px",
  borderRadius: "0",
  cursor: "pointer",
  _hover: { background: "cocoa.800" },
});
const body = css({
  flex: 1,
  overflowY: "auto",
  padding: "8px 20px",
  overscrollBehavior: "contain",
});
const row = css({
  display: "grid",
  // 고르기 체크박스, 사진, 이름과 수량, 금액과 삭제
  // 한 줄의 네 칸: 고르기 체크박스 · 사진 · 이름과 수량 · 금액과 삭제 버튼.
  gridTemplateColumns: { base: "36px 56px 1fr auto", sm: "44px 76px 1fr auto" },
  gap: { base: "10px", sm: "14px" },
  alignItems: "start",
  paddingBlock: "16px",
  borderBlockEnd: "1px solid {colors.cocoa.800}",
});
const thumb = css({
  width: { base: "56px", sm: "76px" },
  height: { base: "56px", sm: "76px" },
  objectFit: "cover",
  borderRadius: "0",
});
const rowName = css({ fontSize: "0.98rem", marginBlockEnd: "8px" });
const foot = css({
  display: "grid",
  gap: "10px",
  padding: "16px 20px 20px",
  borderBlockStart: "1px solid {colors.cocoa.700}",
});
const line = css({ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" });
const total = css({
  display: "flex",
  justifyContent: "space-between",
  fontSize: "1.2rem",
  fontWeight: "600",
});
const empty = css({
  display: "grid",
  gap: "12px",
  justifyItems: "center",
  paddingBlock: "48px",
  textAlign: "center",
  color: "muted",
});
const emptyLink = css({
  display: "inline-block",
  paddingBlock: "8px",
  color: "cream",
  textDecoration: "underline",
  textUnderlineOffset: "4px",
  _hover: { color: "caramel" },
});
const srOnly = css({ srOnly: true });
const check = css({
  width: "20px",
  height: "20px",
  accentColor: "{colors.caramel}",
  cursor: "pointer",
});
const selectRow = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  minHeight: "44px",
  borderBlockEnd: "1px solid {colors.cocoa.800}",
  fontSize: "0.92rem",
  cursor: "pointer",
});
const pick = css({
  display: "grid",
  placeItems: "center",
  minWidth: { base: "36px", sm: "44px" },
  minHeight: "44px",
  cursor: "pointer",
});
const notice = css({ color: "caramel", fontSize: "0.92rem" });

export function CartDrawer() {
  const t = useTranslations("cart");
  const productName = useProductName();
  const tProduct = useTranslations("product");
  const tOrders = useTranslations("orders");
  const locale = useLocale();
  const [open, setOpen] = useAtom(cartOpenAtom);
  const setLines = useSetAtom(cartLinesAtom);
  const [excluded, setExcluded] = useAtom(cartExcludedAtom);
  // 담기 버튼이 정한 알림. 서랍은 모달이라 열리면 바깥이 비활성(inert)이 되어 바깥 알림 영역은 읽히지 않으므로,
  // 서랍의 설명으로 연결해 열릴 때 제목과 함께 읽히게 합니다. 닫으면 비웁니다.
  const [announcement, setAnnouncement] = useAtom(cartAnnouncementAtom);
  // 목록은 담은 상품 전체, 합계와 주문은 고른 상품만 계산합니다.
  // 목록은 담은 상품 전체(체크 해제한 것도 보임)를, 합계·결제는 체크한 상품만 계산합니다.
  const summary = useCartSummary("all");
  const selected = useCartSummary("selected");
  const allSlugs = summary.lines.map(({ product }) => product.slug);
  const selectedCount = selected.lines.length;
  // 체크하면 "제외 목록"에서 빼고, 해제하면 목록에 더합니다(기본값이 "모두 주문"이라 제외한 것만 기억).
  const toggle = (slug: string, on: boolean) =>
    setExcluded((current) => (on ? current.filter((item) => item !== slug) : [...current, slug]));
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) {
      // showModal()은 바깥을 비활성(inert)으로 만들고 초점을 서랍 안에 가둡니다.
      element.showModal();
      // 서랍이 열려 있는 동안 뒤 화면이 스크롤되지 않게 부드러운 스크롤을 멈춥니다.
      getLenis()?.stop();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  return (
    <>
      {/* 배경을 누르면 닫는 마우스 지름길이다. 키보드로는 Esc와 닫기 버튼으로 닫는다. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <dialog
        ref={ref}
        className={dialog}
        aria-labelledby="cart-title"
        aria-describedby={announcement ? "cart-announcement" : undefined}
        onClose={() => {
          setOpen(false);
          setAnnouncement("");
          getLenis()?.start();
        }}
        onClick={(event) => {
          // 서랍 바깥(배경, ::backdrop)을 누르면 닫습니다. 서랍 안쪽 클릭은 target이 다른 요소라 닫히지 않습니다.
          if (event.target === ref.current) setOpen(false);
        }}
      >
        <p id="cart-announcement" className={srOnly}>
          {announcement}
        </p>
        <div className={head}>
          <h2 id="cart-title" className={title}>
            {t("title")}
          </h2>
          <button
            type="button"
            className={iconButton}
            aria-label={t("close")}
            onClick={() => setOpen(false)}
          >
            <Icon name="cross" />
          </button>
        </div>
        {/* 목록 안에서는 Lenis가 스크롤을 가로채지 않고 브라우저 기본 스크롤을 쓰게 합니다. */}
        <div className={body} data-lenis-prevent>
          {summary.lines.length === 0 ? (
            <div className={empty}>
              <p>{t("empty")}</p>
              <Link href="/orders" className={emptyLink} onClick={() => setOpen(false)}>
                {tOrders("link")}
              </Link>
            </div>
          ) : (
            <>
              <label className={selectRow}>
                <input
                  type="checkbox"
                  className={check}
                  checked={selectedCount === allSlugs.length}
                  ref={(input) => {
                    if (input)
                      // 일부만 골랐을 때 "전체 선택" 칸을 반쯤 채운 모양(indeterminate)으로 보여 줍니다. HTML 속성이 아니라 DOM 속성이라 ref로 설정합니다.
                      input.indeterminate = selectedCount > 0 && selectedCount < allSlugs.length;
                  }}
                  onChange={(event) => setExcluded(event.target.checked ? [] : allSlugs)}
                />
                {t("selectAll")}
                <span>{t("selected", { count: selectedCount, total: allSlugs.length })}</span>
              </label>
              <ul>
                {summary.lines.map(({ product, quantity, lineTotal }) => {
                  const name = productName(product.slug);
                  return (
                    <li key={product.slug} className={row}>
                      <label className={pick}>
                        <input
                          type="checkbox"
                          className={check}
                          checked={!excluded.includes(product.slug)}
                          onChange={(event) => toggle(product.slug, event.target.checked)}
                        />
                        <span className={srOnly}>{t("select", { name })}</span>
                      </label>
                      <Image
                        unoptimized
                        src={product.image.src}
                        alt=""
                        width={152}
                        height={152}
                        sizes="76px"
                        className={thumb}
                      />
                      <div>
                        <p className={rowName}>{name}</p>
                        <QuantityStepper
                          value={quantity}
                          max={MAX_QUANTITY}
                          label={`${tProduct("quantity")}: ${name}`}
                          decreaseLabel={tProduct("decrease")}
                          increaseLabel={tProduct("increase")}
                          onChange={(next) =>
                            setLines((lines) => setLineQuantity(lines, product.slug, next))
                          }
                        />
                      </div>
                      <div>
                        <p>{formatMoney(lineTotal, locale)}</p>
                        <button
                          type="button"
                          className={iconButton}
                          aria-label={t("remove", { name })}
                          onClick={() => {
                            setLines((lines) => removeLine(lines, product.slug));
                            // 삭제한 상품이 "제외 목록"에 남지 않도록 같이 정리합니다.
                            toggle(product.slug, true);
                          }}
                        >
                          <Icon name="trash" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
        {summary.lines.length > 0 ? (
          <div className={foot}>
            <p className={line}>
              <span>{t("subtotal")}</span>
              <span>{formatMoney(selected.subtotal, locale)}</span>
            </p>
            <p className={line}>
              <span>{t("shipping")}</span>
              <span>{formatMoney(selected.shipping, locale)}</span>
            </p>
            <p className={total}>
              <span>{t("total")}</span>
              <span>{formatMoney(selected.total, locale)}</span>
            </p>
            {selectedCount > 0 ? (
              <Link href="/checkout" className={buttonRecipe()} onClick={() => setOpen(false)}>
                {t("checkoutSelected", { count: selectedCount })}
                <Icon name="arrow-right" />
              </Link>
            ) : (
              <p className={notice}>{t("noneSelected")}</p>
            )}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
