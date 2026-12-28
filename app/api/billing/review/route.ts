import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getNextMonthly30th, getOrInitPlatformBilling } from "@/lib/billing";

export const dynamic = "force-dynamic";

function renderHtml(title: string, message: string, isSuccess: boolean) {
  const accent = isSuccess ? "#16a34a" : "#dc2626";
  return new NextResponse(
    `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${title}</title>
    </head>
    <body style="margin:0;padding:40px 16px;background:#09090b;color:#fafafa;font-family:'Segoe UI',Arial,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;">
      <div style="max-width:480px;width:100%;background:#111418;border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:32px;text-align:center;">
        <div style="width:48px;height:48px;border-radius:999px;background:${accent}22;border:1px solid ${accent}66;color:${accent};font-size:24px;line-height:48px;margin:0 auto 16px;">
          ${isSuccess ? "✓" : "✕"}
        </div>
        <h1 style="margin:0 0 10px;font-size:20px;">${title}</h1>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#a1a1aa;">${message}</p>
        <a href="/billing-portal" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 20px;border-radius:8px;">
          Open Billing Portal
        </a>
      </div>
    </body>
    </html>`,
    {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );
}

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token")?.trim();
    const action = request.nextUrl.searchParams.get("action")?.trim();

    if (!token || (action !== "approve" && action !== "reject")) {
      return renderHtml(
        "Invalid Review Link",
        "The review token or action is missing or invalid.",
        false
      );
    }

    const submission = await prisma.billingSubmission.findUnique({
      where: { approvalToken: token },
    });

    if (!submission) {
      return renderHtml(
        "Submission Not Found",
        "This payment submission could not be found.",
        false
      );
    }

    if (submission.status !== "PENDING") {
      return renderHtml(
        `Already ${submission.status}`,
        `This submission (Rs. ${submission.amount.toLocaleString()}) was already marked as ${submission.status}.`,
        submission.status === "APPROVED"
      );
    }

    if (action === "reject") {
      await prisma.billingSubmission.update({
        where: { id: submission.id },
        data: { status: "REJECTED", reviewedAt: new Date() },
      });
      return renderHtml(
        "Payment Submission Rejected",
        `Marked Rs. ${submission.amount.toLocaleString()} (${submission.reference}) as REJECTED. Billing status remains unchanged.`,
        false
      );
    }

    const billing = await getOrInitPlatformBilling();
    const newTotalPaid = billing.totalPaid + submission.amount;
    const rawMonthPaid = billing.currentMonthPaid + submission.amount;
    const completedCycle = rawMonthPaid >= billing.monthlyTarget;

    const nextDueDate = completedCycle
      ? getNextMonthly30th(billing.nextDueDate)
      : billing.nextDueDate;
    const nextMonthPaid = completedCycle
      ? Math.max(0, rawMonthPaid - billing.monthlyTarget)
      : rawMonthPaid;
    // Jan 30 (Rs. 3,000 remaining of 4,500) + Feb (Rs. 4,500) = Rs. 16,500 total paid;
    // thereafter Rs. 1,500/month for the remaining Rs. 5,000
    const nextMonthlyTarget = completedCycle
      ? newTotalPaid >= 16500
        ? 1500
        : 4500
      : billing.monthlyTarget;

    await prisma.$transaction([
      prisma.billingSubmission.update({
        where: { id: submission.id },
        data: { status: "APPROVED", reviewedAt: new Date() },
      }),
      prisma.platformBilling.update({
        where: { id: "global" },
        data: {
          billingStatus: "active",
          totalPaid: newTotalPaid,
          monthlyTarget: nextMonthlyTarget,
          currentMonthPaid: nextMonthPaid,
          nextDueDate,
        },
      }),
    ]);

    return renderHtml(
      "Payment Approved & Access Unlocked",
      `Approved Rs. ${submission.amount.toLocaleString()} (${submission.reference}). Total paid is now Rs. ${newTotalPaid.toLocaleString()} of Rs. ${billing.totalAgreed.toLocaleString()}. Admin panel and student video access are active.`,
      true
    );
  } catch (error) {
    console.error("Billing review error:", error);
    return renderHtml(
      "Server Error",
      "An error occurred while processing the billing review.",
      false
    );
  }
}
