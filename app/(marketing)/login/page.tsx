import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthForm } from "@/components/auth/AuthForm";
import { sanitizeNextPath } from "@/lib/auth-shared";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Войти в аккаунт",
  description:
    "Вход в личный кабинет Lale: тренажёр турецкого, словарь, грамматика и ваш прогресс на любом устройстве.",
  alternates: { canonical: "/login" },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  const query = await searchParams;
  const rawNext = Array.isArray(query.next) ? query.next[0] : query.next;
  const nextPath = sanitizeNextPath(rawNext, "/app");

  if (user) {
    redirect(nextPath);
  }

  return (
    <section className="relative overflow-hidden py-12 sm:py-20">
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="container-page relative flex flex-col items-center">
        <AuthForm mode="login" nextPath={nextPath} />
      </div>
    </section>
  );
}
