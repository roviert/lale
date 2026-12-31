import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountProvider } from "@/components/platform/account-context";
import { PlatformShell } from "@/components/platform/PlatformShell";
import { getCurrentSessionInfo } from "@/lib/session";
import { getLevelInfo } from "@/lib/xp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Личный кабинет",
    template: "%s — Lale",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSessionInfo();

  if (!session) {
    redirect("/login?next=/app");
  }

  return (
    <AccountProvider
      initialUser={session.user}
      initialAccess={session.access}
      initialLevelInfo={getLevelInfo(session.user.xp)}
      initialPaidUntil={session.paidUntil}
    >
      <PlatformShell>{children}</PlatformShell>
    </AccountProvider>
  );
}
