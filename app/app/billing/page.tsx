import type { Metadata } from "next";

import { BillingView } from "@/components/platform/BillingView";
import { isPaymentsTestModeEnabled, listUserPayments } from "@/lib/billing-store";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Подписка и оплата",
};

export default async function AppBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string; expired?: string }>;
}) {
  const session = await requirePlatformPage({
    next: "/app/billing",
    allowExpired: true,
  });
  const query = await searchParams;
  const payments = await listUserPayments(session.user.id, 20);

  return (
    <BillingView
      initialAccess={session.access}
      initialPaidUntil={session.paidUntil}
      trialEndsAt={session.user.trialEndsAt}
      testModeEnabled={isPaymentsTestModeEnabled()}
      payments={payments.map((payment) => ({
        id: payment.id,
        provider: payment.provider,
        amount: payment.amount,
        status: payment.status,
        createdAt: payment.createdAt,
        paidAt: payment.paidAt,
      }))}
      paidJustNow={query.paid === "1"}
      expiredNotice={query.expired === "1"}
    />
  );
}
