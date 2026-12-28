import crypto from "crypto";
import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/getServerSession";
import {
  DEVELOPER_BILLING_EMAIL,
  getOrInitPlatformBilling,
} from "@/lib/billing";

export const runtime = "nodejs";

const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".pdf"];

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const rawAmount = String(formData.get("amount") || "").trim();
    const reference = String(formData.get("reference") || "").trim();
    const notes = String(formData.get("notes") || "").trim();
    const file = formData.get("slip") as File | null;

    const amount = Math.round(Number(rawAmount));
    if (!amount || isNaN(amount) || amount < 100) {
      return NextResponse.json(
        { error: "Please enter a valid payment amount (Rs. 100 minimum)." },
        { status: 400 }
      );
    }

    if (!reference) {
      return NextResponse.json(
        { error: "Please enter a bank reference or transfer ID." },
        { status: 400 }
      );
    }

    if (!file || file.size === 0) {
      return NextResponse.json(
        { error: "Please upload your bank slip (JPG, PNG, or PDF)." },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
      return NextResponse.json(
        { error: "Invalid file type. Only JPG, PNG, and PDF are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Slip file must be smaller than 10MB." },
        { status: 400 }
      );
    }

    const uploadsDir = path.join(
      process.cwd(),
      "public",
      "uploads",
      "billing-slips"
    );
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const safeFileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    const filePath = path.join(uploadsDir, safeFileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    const slipUrl = `/api/billing/slip?file=${encodeURIComponent(safeFileName)}`;
    const approvalToken = crypto.randomBytes(24).toString("hex");

    const [billing, submission] = await Promise.all([
      getOrInitPlatformBilling(),
      prisma.billingSubmission.create({
        data: {
          amount,
          reference,
          notes: notes || null,
          slipUrl,
          status: "PENDING",
          approvalToken,
        },
      }),
    ]);

    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.NEXTAUTH_URL ||
      new URL(request.url).origin ||
      "https://lms.tradingedgefx.com"
    ).replace(/\/$/, "");

    const fullSlipUrl = `${baseUrl}${slipUrl}`;
    const approveUrl = `${baseUrl}/api/billing/review?token=${approvalToken}&action=approve`;
    const rejectUrl = `${baseUrl}/api/billing/review?token=${approvalToken}&action=reject`;

    const port = Number(process.env.SMTP_PORT) || 465;
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true"
        : port === 465;

    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const pendingAfter = Math.max(
        0,
        billing.totalAgreed - (billing.totalPaid + amount)
      );

      await transporter.sendMail({
        from: `"Trading Edge Billing" <${process.env.SMTP_USER}>`,
        to: DEVELOPER_BILLING_EMAIL,
        subject: `Billing Slip Submitted: Rs. ${amount.toLocaleString()} (${reference})`,
        attachments: [
          {
            filename: safeFileName,
            path: filePath,
            cid: lowerName.endsWith(".pdf") ? undefined : "billingslip@tradingedge",
          },
        ],
        html: `
          <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
            <div style="background:#0f172a;padding:24px 28px;color:#ffffff;">
              <p style="margin:0 0 6px;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#93c5fd;">Platform Billing Verification</p>
              <h1 style="margin:0;font-size:20px;font-weight:700;">New Installment Slip Submitted</h1>
            </div>
            <div style="padding:26px 28px;color:#0f172a;">
              <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
                <tr>
                  <td style="padding:8px 0;color:#64748b;">Submitted By</td>
                  <td style="padding:8px 0;font-weight:600;text-align:right;">${session.user.email}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Amount</td>
                  <td style="padding:8px 0;font-weight:700;color:#16a34a;text-align:right;border-top:1px solid #f1f5f9;">Rs. ${amount.toLocaleString()}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Reference</td>
                  <td style="padding:8px 0;font-weight:600;text-align:right;border-top:1px solid #f1f5f9;">${reference}</td>
                </tr>
                ${
                  notes
                    ? `<tr>
                  <td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Notes</td>
                  <td style="padding:8px 0;text-align:right;border-top:1px solid #f1f5f9;">${notes}</td>
                </tr>`
                    : ""
                }
                <tr>
                  <td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Balance After Approval</td>
                  <td style="padding:8px 0;font-weight:600;text-align:right;border-top:1px solid #f1f5f9;">Rs. ${pendingAfter.toLocaleString()}</td>
                </tr>
              </table>

              <p style="margin:0 0 16px;font-size:13px;">
                <strong>Slip Link:</strong> <a href="${fullSlipUrl}" style="color:#2563eb;">View Uploaded Slip</a>
              </p>

              ${
                !lowerName.endsWith(".pdf")
                  ? `<div style="margin:16px 0;"><img src="cid:billingslip@tradingedge" alt="Bank Slip" style="max-width:100%;border-radius:8px;border:1px solid #e2e8f0;" /></div>`
                  : ""
              }

              <div style="margin:26px 0 8px;text-align:center;">
                <a href="${approveUrl}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;margin-right:10px;">
                  Approve &amp; Unlock (Proceed)
                </a>
                <a href="${rejectUrl}" style="display:inline-block;background:#dc2626;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:8px;">
                  Reject
                </a>
              </div>
              <p style="margin:14px 0 0;font-size:11px;color:#94a3b8;text-align:center;">Submission ID: ${submission.id}</p>
            </div>
          </div>
        `,
      });
    }

    return NextResponse.json({
      success: true,
      submission,
      message:
        "Payment slip submitted! Verification email sent. Access will unlock once approved.",
    });
  } catch (error) {
    console.error("Billing slip submit error:", error);
    return NextResponse.json(
      { error: "Failed to submit payment slip" },
      { status: 500 }
    );
  }
}
