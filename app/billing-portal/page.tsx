import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/getServerSession";
import { AdminLayoutClient } from "@/app/admin/admin-layout-client";
import { isFeatureEnabled } from "@/lib/feature-flags";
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

  const [state, settingsEnabled, testimonialEnabled] = await Promise.all([
    getPlatformBillingState(),
    isFeatureEnabled("settings-page"),
    isFeatureEnabled("testimonial-tool"),
  ]);

  const firstName = session.user.fname || "";
  const lastName = session.user.lname || "";
  const fullName = `${firstName} ${lastName}`.trim();
  const userData = {
    name: fullName || session.user.email.split("@")[0],
    email: session.user.email,
    avatar: "/avatars/shadcn.jpg",
  };

  return (
    <AdminLayoutClient
      user={userData}
      settingsEnabled={settingsEnabled}
      testimonialEnabled={testimonialEnabled}
    >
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
    </AdminLayoutClient>
  );
}
