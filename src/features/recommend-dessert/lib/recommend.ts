import { PRODUCTS, getProduct, type Allergen, type Product } from "@/entities/product";
import { productTastes } from "@/entities/product/index.server";

import {
  ALLERGENS,
  MAX_PICKS,
  MAX_QUERY_LENGTH,
  TASTE_CHIPS,
  type Pick,
  type RawRecommendation,
  type RecommendRequest,
  type Recommendation,
  type TasteChip,
} from "../model/types";

export function isRecommendRequest(body: unknown): body is RecommendRequest {
  const request = body as Partial<RecommendRequest> | null;
  return (
    typeof request?.query === "string" &&
    request.query.length <= MAX_QUERY_LENGTH &&
    Array.isArray(request.chips) &&
    request.chips.length <= TASTE_CHIPS.length &&
    request.chips.every((chip) => TASTE_CHIPS.includes(chip)) &&
    typeof request.locale === "string" &&
    (request.query.trim().length > 0 || request.chips.length > 0)
  );
}

/** 모델의 응답을 믿지 않고, 있는 상품과 지켜야 할 알레르기 조건만 남깁니다. */
export function sanitizeRecommendation(
  raw: RawRecommendation | null,
  requiredExclusions: Allergen[] = [],
): Recommendation {
  const intro = typeof raw?.intro === "string" ? raw.intro : "";
  const modelExclusions = Array.isArray(raw?.excludedAllergens)
    ? ALLERGENS.filter((allergen) => (raw.excludedAllergens as unknown[]).includes(allergen))
    : [];
  // 알레르기 제외 목록 = 사용자가 "견과류 빼고"를 골라 필수가 된 것 + 모델이 문장에서 읽어 낸 것.
  const excluded = new Set<Allergen>([...requiredExclusions, ...modelExclusions]);
  const seen = new Set<string>();
  const picks: Pick[] = [];
  for (const candidate of Array.isArray(raw?.picks) ? raw.picks : []) {
    // 모델 응답의 각 항목은 어떤 모양일지 모르니 값을 하나씩 확인합니다.
    const { slug, reason } = (candidate ?? {}) as { slug?: unknown; reason?: unknown };
    if (typeof slug !== "string" || seen.has(slug)) continue;
    const product = getProduct(slug);
    // 있는 상품이 아니거나 제외할 알레르기 성분이 들었으면 추천에서 뺍니다(모델이 실수해도 안전하게).
    if (!product || product.allergens.some((allergen) => excluded.has(allergen))) continue;
    seen.add(slug);
    picks.push({ slug, reason: typeof reason === "string" ? reason : "" });
    if (picks.length === MAX_PICKS) break;
  }
  return { intro, picks };
}

export function requiredExclusions(chips: TasteChip[]): Allergen[] {
  return chips.includes("nutFree") ? ["nuts"] : [];
}

type LocalWords = {
  productName: (slug: string) => string;
  productDescription: (slug: string) => string;
  categoryName: (product: Product) => string;
  allergenName: (allergen: Allergen) => string;
};

/** API 키가 없거나 호출에 실패할 때 쓰는 규칙 기반 추천입니다. 알레르기 단어가 있으면 안전하게 뺍니다. */
export function recommendLocally(
  { query, chips }: Pick_<RecommendRequest, "query" | "chips">,
  words: LocalWords,
): Pick[] {
  const text = query.toLocaleLowerCase();
  const excluded = new Set<Allergen>(requiredExclusions(chips));
  for (const allergen of ALLERGENS) {
    const name = words.allergenName(allergen).toLocaleLowerCase();
    if (name && text.includes(name)) excluded.add(allergen);
  }
  const scored = PRODUCTS.filter(
    (product) => !product.allergens.some((allergen) => excluded.has(allergen)),
  ).map((product, index) => {
    const tastes: readonly string[] = productTastes(product.slug);
    // 점수 규칙: 고른 맛이 맞으면 +2씩, 문장에 상품 이름이 있으면 +5, 분류 이름이 있으면 +3.
    let score = chips.filter((chip) => tastes.includes(chip)).length * 2;
    if (text && text.includes(words.productName(product.slug).toLocaleLowerCase())) score += 5;
    if (text && text.includes(words.categoryName(product).toLocaleLowerCase())) score += 3;
    return { product, score, index };
  });
  return (
    scored
      // 점수가 높은 순, 같으면 원래 목록 순서대로 정렬합니다.
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, MAX_PICKS)
      .map(({ product }) => ({
        slug: product.slug,
        reason: words.productDescription(product.slug),
      }))
  );
}

type Pick_<T, K extends keyof T> = { [P in K]: T[P] };
