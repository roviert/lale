import type { Metadata } from "next";

import { ProfileView } from "@/components/platform/ProfileView";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Профиль и настройки",
};

export default async function AppProfilePage() {
  await requirePlatformPage({ next: "/app/profile", allowExpired: true });

  return (
    <div className="space-y-6" data-testid="profile-page">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Аккаунт и данные
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
          Профиль и настройки
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Управляйте именем, паролем и учебными данными. Очки опыта (XP) и награды за изученные слова хранятся на сервере.
        </p>
      </header>

      <ProfileView />
    </div>
  );
}
