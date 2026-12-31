import type { Metadata } from "next";

import { SplashScreen } from "@/components/layout/SplashScreen";
import { AlphabetSection } from "@/components/sections/AlphabetSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { FaqSection } from "@/components/sections/FaqSection";
import { GrammarSection } from "@/components/sections/GrammarSection";
import { Hero } from "@/components/sections/Hero";
import { MethodSection } from "@/components/sections/MethodSection";
import { TrainerSection } from "@/components/sections/TrainerSection";
import { VocabSection } from "@/components/sections/VocabSection";
import { FAQ_ITEMS } from "@/data/faq";
import { MONTHLY_PRICE_UZS, PRICING_LABEL } from "@/lib/subscription";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  getSiteUrl,
  pageOpenGraph,
} from "@/lib/site";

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
      "Частотный словарь из 500 турецких слов с переводом, категориями и примерами",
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

export default function HomePage() {
  return (
    <>
      <SplashScreen />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <Hero />
      <MethodSection />
      <AlphabetSection />
      <TrainerSection />
      <GrammarSection />
      <VocabSection />
      <FaqSection />
      <ContactSection />
    </>
  );
}
