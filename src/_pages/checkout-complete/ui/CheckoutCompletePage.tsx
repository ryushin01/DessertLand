import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { retrievePaidOrder } from "@/features/stripe-checkout/index.server";

import { CompleteView } from "./CompleteView";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ session_id?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: `${t("metaTitle")} | Dessert Land`, robots: { index: false } };
}

export default async function CheckoutCompletePage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { session_id: sessionId } = await searchParams;
  // 주소의 세션 ID를 믿지 않고 서버가 Stripe에 직접 결제 여부를 확인합니다. 확인되지 않으면 null이라 "확인할 수 없음" 화면이 나옵니다.
  const order = typeof sessionId === "string" ? await retrievePaidOrder(sessionId, locale) : null;
  return <CompleteView order={order ? { ...order, sessionId: sessionId as string } : null} />;
}
