import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { parseBuyNow } from "@/features/buy-now";
import { isStripeEnabled } from "@/features/stripe-checkout/index.server";

import { CheckoutView } from "./CheckoutView";

type CheckoutPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    buy?: string | string[];
    qty?: string | string[];
    canceled?: string | string[];
  }>;
};

export async function generateMetadata({ params }: CheckoutPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  // 결제 화면은 검색 결과에 나오지 않게 합니다.
  return { title: `${t("metaTitle")} | Dessert Land`, robots: { index: false } };
}

export default async function CheckoutPage({ params, searchParams }: CheckoutPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { buy, qty, canceled } = await searchParams;
  return (
    <CheckoutView
      buyNow={parseBuyNow(buy, qty)}
      stripeEnabled={isStripeEnabled()}
      canceled={canceled === "1"}
    />
  );
}
