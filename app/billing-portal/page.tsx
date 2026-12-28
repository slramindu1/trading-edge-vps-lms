import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/getServerSession";
import {
  getPlatformBillingState,
  INITIAL_PAYMENTS_HISTORY,
  WORK_PACKAGES,
} from "@/lib/billing";
import { BillingPortalClient } from "./_components/BillingPortalClient";

export const dynamic = "force-dynamic";

export default async function BillingPortalPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }
  if (session.user.user_type_id !== 1) {
    redirect("/dashboard");
  }

  const state = await getPlatformBillingState();

  return (
    <BillingPortalClient
      billing={{
        billingStatus: state.billing.billingStatus,
        effectiveStatus: state.effectiveStatus,
        totalAgreed: state.billing.totalAgreed,
        totalPaid: state.billing.totalPaid,
        pendingBalance: state.pendingBalance,
        monthlyTarget: state.billing.monthlyTarget,
        currentMonthPaid: state.billing.currentMonthPaid,
        currentMonthRemaining: state.currentMonthRemaining,
        nextDueDate: state.billing.nextDueDate.toISOString(),
      }}
      workPackages={WORK_PACKAGES}
      initialPayments={INITIAL_PAYMENTS_HISTORY}
      submissions={state.submissions.map((s) => ({
        id: s.id,
        amount: s.amount,
        reference: s.reference,
        notes: s.notes,
        slipUrl: s.slipUrl,
        status: s.status,
        createdAt: s.createdAt.toISOString(),
      }))}
    />
  );
}
