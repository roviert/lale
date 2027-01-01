import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthForm } from "@/components/auth/AuthForm";
import { sanitizeNextPath } from "@/lib/auth-shared";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Регистрация — 2 месяца бесплатно",
  description:
    "Создайте аккаунт Lale и учите турецкий 2 месяца бесплатно: карточки, словарь 5000, грамматика с озвучкой и очки XP. Далее 79 000 сум в месяц.",
  alternates: { canonical: "/register" },
};

export default async function RegisterPage({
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
        <AuthForm mode="register" nextPath={nextPath} />
      </div>
    </section>
  );
}
