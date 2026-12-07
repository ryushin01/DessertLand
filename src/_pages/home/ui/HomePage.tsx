import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates, siteOpenGraph } from "@/shared/i18n";
import { CategoryShowcase } from "./CategoryShowcase";
import { DessertAdvisor } from "./DessertAdvisor";
import { Hero } from "./Hero";
import { IntroCurtain } from "./IntroCurtain";
import { Manifesto } from "./Manifesto";
import { SectionDots } from "./SectionDots";
import { SliceZoom } from "./SliceZoom";
import { SweetTrail } from "./SweetTrail";
import { worldStops } from "../lib/world-stops";
import { WorldTour } from "./WorldTour";

type HomePageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const title = `Dessert Land — ${t("title")}`;
  const description = t("description");
  return {
    title,
    description,
    alternates: localeAlternates(locale),
    openGraph: siteOpenGraph(title, description),
  };
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  // 이 요청의 언어를 알려 페이지를 정적으로 만들 수 있게 합니다.
  setRequestLocale(locale);
  return (
    <>
      <IntroCurtain />
      <SectionDots />
      <Hero />
      <Manifesto />
      <CategoryShowcase />
      <SliceZoom />
      <WorldTour stops={worldStops()} />
      <DessertAdvisor />
      <SweetTrail />
    </>
  );
}
