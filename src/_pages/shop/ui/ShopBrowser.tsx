"use client";

import { useLocale, useTranslations } from "next-intl";
import { ViewTransition, useDeferredValue, useMemo, useState } from "react";
import { css } from "styled-system/css";

import {
  ALLERGENS,
  TASTES,
  applyOverrides,
  countryName,
  useCatalogOverrides,
  useProductName,
  type Allergen,
  type Product,
  type Taste,
} from "@/entities/product";
import { Link } from "@/shared/i18n";
import { useMotionEnabled } from "@/shared/lib/motion";

import {
  NO_FILTERS,
  SHOP_SORTS,
  filterProducts,
  hasFilters,
  isShopSort,
  sortProducts,
  type ShopFilters,
  type ShopSort,
} from "../model/filter-products";
import { ProductScroller } from "./ProductScroller";
import { pill, pillList } from "./pill";

const area = css({
  position: "relative",
  zIndex: 2,
  display: "grid",
  gap: "20px",
  paddingBlockStart: "20px",
  paddingInline: { base: "16px", md: "56px" },
});
const field = css({ display: "grid", gap: "8px", maxWidth: "28rem" });
const label = css({ fontSize: "0.9rem", fontWeight: "500" });
const searchStyle = css.raw({
  width: "100%",
  minHeight: "48px",
  paddingInline: "18px",
  borderRadius: "0",
  border: "1px solid {colors.muted}",
  background: "cocoa.950",
  color: "cream",
  fontSize: "1rem",
});
const search = css(searchStyle);
// 기본 화살표는 안쪽 여백과 상관없이 테두리에 붙어 그려지므로, 끄고 글자 왼쪽 여백(18px)만큼 띄워 직접 둡니다.
const sortSelect = css(searchStyle, {
  // 강제 색 모드에서는 고정 색 화살표가 안 보일 수 있어, 그 밖에서만 바꿉니다.
  "@media (forced-colors: none)": {
    appearance: "none",
    // 긴 선택지 글이 겹치지 않게 화살표 자리를 비웁니다.
    paddingInlineEnd: "44px",
    background: `url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="12" height="8" fill="none" stroke="white"><path d="M1 1l5 5 5-5"/></svg>') no-repeat right 18px center token(colors.cocoa.950)`,
  },
});
const groups = css({ display: "flex", flexWrap: "wrap", gap: "16px 32px" });
const group = css({ display: "grid", gap: "8px" });
const empty = css({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" });
const advisorLink = css({
  display: "inline-block",
  paddingBlock: "8px",
  textDecoration: "underline",
  textUnderlineOffset: "4px",
  _hover: { color: "caramel" },
});

// 목록에 값이 있으면 빼고 없으면 더하는 범용 토글입니다(맛·성분 선택에 함께 씀).
const toggle = <T,>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

type ShopBrowserProps = {
  products: Product[];
  /** 목록 상품들의 맛(slug → 맛). 맛 표는 서버에만 있어 서버가 골라 넘깁니다. */
  tastesBySlug: Record<string, readonly Taste[]>;
  categoryKey: string;
};

/** 이름·나라 찾기, 맛 고르기, 빼고 싶은 성분으로 목록을 좁히고 가격·이름 순서로 늘어놓습니다. 주소는 바꾸지 않아 목록 페이지는 정적으로 남습니다. */
export function ShopBrowser({ products: original, tastesBySlug, categoryKey }: ShopBrowserProps) {
  const t = useTranslations("shop");
  const tAdvisor = useTranslations("advisor");
  const tAllergens = useTranslations("allergens");
  const productName = useProductName();
  const locale = useLocale();
  const motion = useMotionEnabled();
  // 공개 데모: 어드민이 숨긴 상품은 빼고, 고친 가격·성분·맛을 반영합니다(데모가 꺼지면 빈 값).
  const overrides = useCatalogOverrides();
  // 공개 데모에서 어드민이 숨기거나 고친 값을 반영합니다. 재료가 같으면 다시 계산하지 않습니다.
  const products = useMemo(() => applyOverrides(original, overrides), [original, overrides]);
  const [filters, setFilters] = useState<ShopFilters>(NO_FILTERS);
  // 입력하는 동안 목록 다시 그리기가 글자 입력을 막지 않게 합니다.
  // 입력은 즉시 반영하고, 무거운 목록 거르기·그리기는 한 박자 늦춰 글자 입력이 끊기지 않게 합니다.
  const deferred = useDeferredValue(filters);
  // 목록 순서. 주소에 남기지 않아 목록 페이지는 정적으로 남고, 처음에는 카탈로그 순서입니다.
  const [sort, setSort] = useState<ShopSort>("default");

  const visible = useMemo(
    () =>
      // 먼저 거르고, 남은 것만 고른 순서로 늘어놓습니다.
      sortProducts(
        filterProducts(products, deferred, {
          name: productName,
          country: (product) => countryName(product.country, locale),
          // 맛은 어드민이 고친 값이 있으면 그것을, 없으면 서버가 넘겨 준 기본 맛 표를 씁니다.
          tastes: (slug) => overrides[slug]?.tastes ?? tastesBySlug[slug] ?? [],
        }),
        sort,
        productName,
        locale,
      ),
    [products, deferred, productName, locale, tastesBySlug, overrides, sort],
  );
  // 분류·검색어·맛·성분이 바뀔 때마다 달라지는 키입니다. 키가 바뀌면 React가 목록을 새로 만들어 화면 전환(ViewTransition)이 일어납니다.
  const listKey = `${categoryKey}|${deferred.query.trim()}|${deferred.tastes.join()}|${deferred.excluded.join()}|${sort}`;

  return (
    <>
      <div className={area}>
        <div className={field}>
          <label htmlFor="shop-search" className={label}>
            {t("searchLabel")}
          </label>
          <input
            id="shop-search"
            type="search"
            className={search}
            value={filters.query}
            placeholder={t("searchPlaceholder")}
            autoComplete="off"
            onChange={(event) =>
              setFilters((current) => ({ ...current, query: event.target.value }))
            }
          />
        </div>
        <div className={groups}>
          <div role="group" aria-labelledby="shop-taste-label" className={group}>
            <p id="shop-taste-label" className={label}>
              {t("tasteFilter")}
            </p>
            <ul className={pillList}>
              {TASTES.map((taste: Taste) => (
                <li key={taste}>
                  <button
                    type="button"
                    className={pill}
                    aria-pressed={filters.tastes.includes(taste)}
                    onClick={() =>
                      setFilters((current) => ({
                        ...current,
                        tastes: toggle(current.tastes, taste),
                      }))
                    }
                  >
                    {tAdvisor(`chips.${taste}`)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div role="group" aria-labelledby="shop-allergen-label" className={group}>
            <p id="shop-allergen-label" className={label}>
              {t("allergenFilter")}
            </p>
            <ul className={pillList}>
              {ALLERGENS.map((allergen: Allergen) => (
                <li key={allergen}>
                  <button
                    type="button"
                    className={pill}
                    aria-pressed={filters.excluded.includes(allergen)}
                    onClick={() =>
                      setFilters((current) => ({
                        ...current,
                        excluded: toggle(current.excluded, allergen),
                      }))
                    }
                  >
                    {tAllergens(allergen)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {/* 정렬 칸은 검색 칸과 같은 모양(field·search)을 쓰고 화살표 자리만 더합니다. */}
        <div className={field}>
          <label htmlFor="shop-sort" className={label}>
            {t("sortLabel")}
          </label>
          <select
            id="shop-sort"
            className={sortSelect}
            value={sort}
            onChange={(event) => {
              // 선택지 밖의 값(개발자 도구로 고친 값 등)은 받지 않습니다.
              if (isShopSort(event.target.value)) setSort(event.target.value);
            }}
          >
            {SHOP_SORTS.map((option) => (
              <option key={option} value={option}>
                {t(`sort.${option}`)}
              </option>
            ))}
          </select>
        </div>
        <p role="status">{t("results", { count: visible.length })}</p>
        {visible.length === 0 ? (
          <div className={empty}>
            <p>{t("noResults")}</p>
            {hasFilters(filters) ? (
              <button type="button" className={pill} onClick={() => setFilters(NO_FILTERS)}>
                {t("reset")}
              </button>
            ) : null}
          </div>
        ) : null}
        <p>
          <Link href="/#advisor" className={advisorLink}>
            {tAdvisor("shopLink")}
          </Link>
        </p>
      </div>
      {motion ? (
        <ViewTransition key={listKey} enter="shop-list-in" exit="shop-list-out" default="none">
          <ProductScroller products={visible} />
        </ViewTransition>
      ) : (
        <ProductScroller key={listKey} products={visible} />
      )}
    </>
  );
}
