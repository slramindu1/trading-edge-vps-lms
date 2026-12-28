import { prisma } from "@/lib/prisma";

export const DEVELOPER_BILLING_EMAIL = "ramindu.jiat@gmail.com";

export const WORK_PACKAGES = [
  {
    category: "August 13 Plan",
    title: "Chapter Locking System",
    amount: 3000,
    status: "Delivered",
  },
  {
    category: "August 13 Plan",
    title: "Testimonial Customization",
    amount: 3500,
    status: "Delivered",
  },
  {
    category: "August 13 Plan",
    title: "Automatic Student Deactivating & Expiry",
    amount: 1500,
    status: "Delivered",
  },
  {
    category: "August 13 Plan",
    title: "Landing Page Boost + SEO",
    amount: 2500,
    status: "Delivered",
  },
  {
    category: "August 13 Plan",
    title: "Security Hardening, Fast DB, Missing Pages, Optimization & Last Seen",
    amount: 5000,
    status: "Delivered",
  },
  {
    category: "Recent Update",
    title: "Free Training Series, Admin Announcements, SMTP & Checkout Updates",
    amount: 6000,
    status: "Delivered",
  },
];

export const INITIAL_PAYMENTS_HISTORY = [
  { date: "2026-08-24", label: "Chapter Lock Complete", amount: 3000 },
  { date: "2026-10-04", label: "Installment #2", amount: 1500 },
  { date: "2026-11-01", label: "Installment #3", amount: 1500 },
  { date: "2026-12-01", label: "Installment #4", amount: 1500 },
  { date: "2026-12-28", label: "Month 1 Partial Installment (of Rs. 4,500)", amount: 1500 },
];

export function getNextMonthly30th(afterDate: Date = new Date()): Date {
  // Compute 30th of next month in Asia/Colombo (+05:30)
  const colomboOffsetMs = 5.5 * 60 * 60 * 1000;
  const local = new Date(afterDate.getTime() + colomboOffsetMs);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth() + 1; // next month (0-indexed + 1)
  const targetYear = month > 11 ? year + 1 : year;
  const targetMonth = month % 12;
  const monthStr = String(targetMonth + 1).padStart(2, "0");
  const dayStr = targetMonth === 1 ? "28" : "30";
  return new Date(`${targetYear}-${monthStr}-${dayStr}T23:59:59+05:30`);
}

export async function getOrInitPlatformBilling() {
  const existing = await prisma.platformBilling.findUnique({
    where: { id: "global" },
  });
  if (existing) return existing;

  return prisma.platformBilling.create({
    data: {
      id: "global",
      billingStatus: "active",
      totalAgreed: 21500,
      totalPaid: 9000,
      monthlyTarget: 4500,
      currentMonthPaid: 1500,
      nextDueDate: new Date("2027-01-30T23:59:59+05:30"),
    },
  });
}

export function computeEffectiveBillingStatus(billing: {
  billingStatus: string;
  totalAgreed: number;
  totalPaid: number;
  nextDueDate: Date;
}): "active" | "locked" {
  if (billing.totalPaid >= billing.totalAgreed) {
    return "active";
  }
  if (billing.billingStatus === "locked") {
    return "locked";
  }
  if (Date.now() > new Date(billing.nextDueDate).getTime()) {
    return "locked";
  }
  return "active";
}

export async function getPlatformBillingState() {
  const [billing, submissions] = await Promise.all([
    getOrInitPlatformBilling(),
    prisma.billingSubmission.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  const effectiveStatus = computeEffectiveBillingStatus(billing);
  const pendingBalance = Math.max(0, billing.totalAgreed - billing.totalPaid);
  const currentMonthRemaining = Math.max(
    0,
    Math.min(pendingBalance, billing.monthlyTarget - billing.currentMonthPaid)
  );

  return {
    billing,
    effectiveStatus,
    pendingBalance,
    currentMonthRemaining,
    submissions,
  };
}
