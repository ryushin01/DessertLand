"use client";

import { useEffect, useState } from "react";

import { z } from "zod";

import { loadHttp } from "@/shared/api";

import type { AdminLocale } from "./schema";

type ProductTexts = Record<string, { name: string; description: string }>;
const textsSchema = z.object({
  products: z.record(z.string(), z.object({ name: z.string(), description: z.string() })),
});

/**
 * 언어별 상품 이름·설명 원문(메시지 파일). 서버(`GET /api/admin/product-texts`)가 고른 언어만 보내,
 * 10개 언어 메시지를 어드민 번들에 싣지 않습니다. 같은 출처라 오프라인에서도 읽힙니다. 같은 언어는 한 번만 받습니다.
 */
// 언어별로 요청(Promise)을 저장해 두어, 같은 언어를 여러 번 불러도 서버 요청은 한 번만 보냅니다.
const cache = new Map<AdminLocale, Promise<ProductTexts>>();

export function loadProductTexts(locale: AdminLocale): Promise<ProductTexts> {
  let pending = cache.get(locale);
  if (!pending) {
    pending = (async () => {
      const { http } = await loadHttp();
      const body: unknown = await http
        .url(`/api/admin/product-texts?locale=${locale}`)
        .get()
        .json();
      // 서버 응답도 외부 입력이라 zod로 모양을 확인한 뒤 씁니다.
      return textsSchema.parse(body).products;
    })();
    // 실패하면 다음에 다시 받습니다.
    pending.catch(() => cache.delete(locale));
    cache.set(locale, pending);
  }
  return pending;
}

/** 고른 언어의 상품 문구. 받기 전에는 null입니다. */
export function useProductTexts(locale: AdminLocale): ProductTexts | null {
  const [texts, setTexts] = useState<{ locale: AdminLocale; value: ProductTexts } | null>(null);
  useEffect(() => {
    // 언어를 빠르게 바꿨을 때 늦게 도착한 옛 응답이 화면을 덮어쓰지 않게 하는 표시입니다(정리 함수에서 false로 바꿈).
    let alive = true;
    loadProductTexts(locale)
      .then((value) => {
        if (alive) setTexts({ locale, value });
      })
      .catch(() => {
        // 받지 못하면 slug로 보여 줍니다.
      });
    return () => {
      alive = false;
    };
  }, [locale]);
  // 받아 둔 문구가 지금 고른 언어의 것일 때만 돌려줍니다(언어가 바뀐 직후의 옛 값 방지).
  return texts?.locale === locale ? texts.value : null;
}
