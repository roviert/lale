import type { Metadata } from "next";

import { DashboardView } from "@/components/platform/DashboardView";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Обзор кабинета",
};

export default async function AppDashboardPage() {
  await requirePlatformPage({ next: "/app" });
  return <DashboardView />;
}
