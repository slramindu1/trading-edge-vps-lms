"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  Receipt,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface BillingSummary {
  billingStatus: string;
  effectiveStatus: "active" | "locked";
  totalAgreed: number;
  totalPaid: number;
  pendingBalance: number;
  monthlyTarget: number;
  currentMonthPaid: number;
  currentMonthRemaining: number;
  nextDueDate: string;
}

interface WorkPackage {
  category: string;
  title: string;
  amount: number;
  status: string;
}

interface InitialPayment {
  date: string;
  label: string;
  amount: number;
}

interface SubmissionItem {
  id: string;
  amount: number;
  reference: string;
  notes: string | null;
  slipUrl: string;
  status: string;
  createdAt: string;
}

interface Props {
  billing: BillingSummary;
  workPackages: WorkPackage[];
  initialPayments: InitialPayment[];
  submissions: SubmissionItem[];
}

export function BillingPortalClient({
  billing,
  workPackages,
  initialPayments,
  submissions: initialSubmissions,
}: Props) {
  const router = useRouter();
  const [submissions, setSubmissions] = React.useState(initialSubmissions);
  const [amount, setAmount] = React.useState(
    String(billing.currentMonthRemaining || billing.monthlyTarget)
  );
  const [reference, setReference] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [slipFile, setSlipFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const isLocked = billing.effectiveStatus === "locked";
  const formattedDue = new Date(billing.nextDueDate).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const upcomingSchedule = React.useMemo(() => {
    const items: { label: string; dueDate: string; amount: number; note: string }[] = [];
    let remaining = billing.pendingBalance;
    if (remaining <= 0) return items;

    let projectedPaid = billing.totalPaid;
    const firstDue = new Date(billing.nextDueDate);
    const firstAmount =
      billing.currentMonthRemaining > 0
        ? Math.min(remaining, billing.currentMonthRemaining)
        : Math.min(remaining, billing.monthlyTarget);

    items.push({
      label: "Next Installment (Current Cycle)",
      dueDate: firstDue.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      amount: firstAmount,
      note:
        billing.currentMonthPaid > 0
          ? `Rs. ${billing.currentMonthPaid.toLocaleString()} already paid of Rs. ${billing.monthlyTarget.toLocaleString()}`
          : "Current cycle installment",
    });
    remaining -= firstAmount;
    projectedPaid += firstAmount;

    let monthOffset = 1;
    while (remaining > 0 && monthOffset <= 12) {
      const next = new Date(
        firstDue.getFullYear(),
        firstDue.getMonth() + monthOffset,
        1
      );
      // Clamp to 30th (or 28th for Feb)
      const targetDay = next.getMonth() === 1 ? 28 : 30;
      next.setDate(targetDay);

      // Month 2 (Feb) is Rs. 4,500 until Rs. 16,500 cumulative is reached; afterwards Rs. 1,500/mo
      const cycleRate = projectedPaid < 16500 ? 4500 : 1500;
      const installment = Math.min(remaining, cycleRate);
      items.push({
        label: `Future Installment #${monthOffset + 1}`,
        dueDate: next.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        amount: installment,
        note:
          installment < cycleRate
            ? "Final remaining balance"
            : cycleRate === 4500
            ? "Month 2 installment (Rs. 4,500)"
            : "Monthly Rs. 1,500 installment (30th)",
      });
      remaining -= installment;
      projectedPaid += installment;
      monthOffset++;
    }
    return items;
  }, [
    billing.pendingBalance,
    billing.totalPaid,
    billing.nextDueDate,
    billing.currentMonthRemaining,
    billing.currentMonthPaid,
    billing.monthlyTarget,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!amount || Number(amount) < 100) {
      toast.error("Enter a valid amount (minimum Rs. 100)");
      return;
    }
    if (!reference.trim()) {
      toast.error("Enter a bank transfer reference");
      return;
    }
    if (!slipFile) {
      toast.error("Please select a bank slip file (JPG, PNG, or PDF)");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("amount", amount.trim());
      formData.append("reference", reference.trim());
      formData.append("notes", notes.trim());
      formData.append("slip", slipFile);

      const res = await fetch("/api/billing/submit", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to submit payment slip");
        return;
      }

      toast.success(
        "Slip submitted! Developer verification email has been sent."
      );
      setSubmissions((prev) => [data.submission, ...prev]);
      setReference("");
      setNotes("");
      setSlipFile(null);
      router.refresh();
    } catch {
      toast.error("Network error submitting payment slip");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Platform Billing &amp; Installment Portal
              </h1>
              <Badge
                variant={isLocked ? "destructive" : "default"}
                className={
                  isLocked
                    ? "gap-1"
                    : "gap-1 bg-emerald-600 hover:bg-emerald-600"
                }
              >
                {isLocked ? (
                  <>
                    <Lock className="w-3 h-3" /> Locked
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3" /> Active
                  </>
                )}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Installment schedule (due 30th of every month), delivered work
              ledger, and bank slip verification.
            </p>
          </div>

          {!isLocked && (
            <Link href="/admin">
              <Button variant="outline" className="gap-2 cursor-pointer">
                <ArrowLeft className="w-4 h-4" />
                Back to Admin Panel
              </Button>
            </Link>
          )}
        </div>

        {/* Locked Alert Banner */}
        {isLocked && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-red-400">
                Admin Panel &amp; Student Video Playback Paused
              </p>
              <p className="text-muted-foreground mt-0.5">
                The monthly installment due on <strong>{formattedDue}</strong> is
                pending. Submit your bank slip below; access unlocks
                immediately once verified.
              </p>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Work Delivered</CardDescription>
              <CardTitle className="text-2xl">
                Rs. {billing.totalAgreed.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Aug 13 Plan (15,500) + Update (6,000)
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Paid So Far</CardDescription>
              <CardTitle className="text-2xl text-emerald-500">
                Rs. {billing.totalPaid.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Verified installments received
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Pending Balance</CardDescription>
              <CardTitle className="text-2xl text-amber-500">
                Rs. {billing.pendingBalance.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Remaining across agreed milestones
            </CardContent>
          </Card>

          <Card className="border-blue-500/30">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-blue-500" />
                Due {formattedDue}
              </CardDescription>
              <CardTitle className="text-2xl text-blue-400">
                Rs. {billing.currentMonthRemaining.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Rs. {billing.currentMonthPaid.toLocaleString()} of Rs.{" "}
              {billing.monthlyTarget.toLocaleString()} paid this month
            </CardContent>
          </Card>
        </div>

        {/* Upcoming / Future Payments Schedule */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-blue-500" />
              Upcoming &amp; Future Installments Schedule
            </CardTitle>
            <CardDescription>
              Scheduled monthly payments due on the 30th of each month until
              the Rs. {billing.pendingBalance.toLocaleString()} balance is
              cleared.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingSchedule.length === 0 ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-400 font-medium">
                All payments are fully settled!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {upcomingSchedule.map((item, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border p-4 space-y-1.5 ${
                      idx === 0
                        ? "border-blue-500/40 bg-blue-500/5"
                        : "border-border bg-muted/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {item.label}
                      </span>
                      <Badge variant={idx === 0 ? "default" : "outline"} className="text-[10px]">
                        {item.dueDate}
                      </Badge>
                    </div>
                    <p className="text-xl font-bold">
                      Rs. {item.amount.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.note}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upload Slip + Submissions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Upload className="w-4 h-4 text-blue-500" />
                Submit Installment Slip
              </CardTitle>
              <CardDescription>
                Upload your bank transfer slip for verification.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="billing-amount">Amount (LKR)</Label>
                  <Input
                    id="billing-amount"
                    type="number"
                    min={100}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="3000"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="billing-ref">
                    Bank / Transfer Reference
                  </Label>
                  <Input
                    id="billing-ref"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g. Commercial Bank #482910"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="billing-notes">Notes (Optional)</Label>
                  <Input
                    id="billing-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Month 1 remaining balance"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="billing-slip">
                    Bank Slip (JPG, PNG, PDF — Max 10MB)
                  </Label>
                  <Input
                    id="billing-slip"
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={(e) => setSlipFile(e.target.files?.[0] || null)}
                    className="cursor-pointer"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting Slip...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Submit Payment Slip
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Receipt className="w-4 h-4 text-blue-500" />
                Submitted Slips ({submissions.length})
              </CardTitle>
              <CardDescription>
                Verification status of uploaded bank slips.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submissions.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  No new slips submitted via this portal yet.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {submissions.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">
                            Rs. {s.amount.toLocaleString()}
                          </span>
                          <Badge
                            variant={
                              s.status === "APPROVED"
                                ? "default"
                                : s.status === "REJECTED"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {s.status === "PENDING" && (
                              <Clock className="w-3 h-3 mr-1" />
                            )}
                            {s.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Ref: {s.reference} &bull;{" "}
                          {new Date(s.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <a
                        href={s.slipUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-500 hover:underline shrink-0"
                      >
                        View Slip <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Work Ledger & Past Payments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-500" />
                Delivered Work Breakdown (Rs. 21,500)
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y text-sm">
              {workPackages.map((item, idx) => (
                <div
                  key={idx}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.category} &bull; {item.status}
                    </p>
                  </div>
                  <span className="font-semibold shrink-0">
                    Rs. {item.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Recorded Installments (Rs. 9,000)
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y text-sm">
              {initialPayments.map((p, idx) => (
                <div
                  key={idx}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-medium">{p.label}</p>
                    <p className="text-xs text-muted-foreground">{p.date}</p>
                  </div>
                  <span className="font-semibold text-emerald-500 shrink-0">
                    + Rs. {p.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
    </div>
  );
}
