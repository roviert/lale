import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LandingScrollLock } from "@/components/layout/LandingScrollLock";
import { Hero } from "@/components/sections/Hero";
import { FAQ_ITEMS } from "@/data/faq";
import { getCurrentUser } from "@/lib/session";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  getSiteUrl,
  pageOpenGraph,
} from "@/lib/site";
import { MONTHLY_PRICE_UZS, PRICING_LABEL } from "@/lib/subscription";

export const dynamic = "force-dynamic";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  openGraph: pageOpenGraph("/"),
};

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: `${siteUrl}/`,
    description: SITE_DESCRIPTION,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    inLanguage: "ru",
    isAccessibleForFree: false,
    offers: {
      "@type": "Offer",
      price: String(MONTHLY_PRICE_UZS),
      priceCurrency: "UZS",
      description: `2 месяца бесплатно с регистрации, затем ${PRICING_LABEL}`,
    },
    featureList: [
      "84 карточки турецких слов с переводом и примерами",
      "7 тематических колод — включая «Животные» и «Местоимения»",
      "Интервальное повторение",
      "Личный аккаунт: прогресс, очки XP и серия дней сохраняются на сервере",
      "Частотный словарь из 5000 турецких слов с переводом и категориями; первые 500 — с примерами",
      "Отметки «Выучено» и «Повторить» с синхронизацией между устройствами",
      "Азбука из 29 турецких букв с русскими подсказками и примерами",
      "Грамматика турецкого: времена глаголов и склонения существительных и местоимений с озвучкой",
      "Озвучка турецких слов, примеров и букв",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  },
];

function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default async function HomePage() {
  // Тем, у кого уже есть аккаунт, не показываем лендинг — сразу в обучение.
  // Заставка при этом всё равно показывается: она живёт в root layout.
  const user = await getCurrentUser();
  if (user) {
    redirect("/app");
  }

  return (
    <>
      <LandingScrollLock />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <Hero />
    </>
  );
}
