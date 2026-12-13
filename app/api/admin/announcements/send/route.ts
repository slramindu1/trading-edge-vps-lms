import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/getServerSession";
import { buildAnnouncementEmail } from "@/lib/email-templates/announcement";

export const maxDuration = 300;

interface IncomingRecipient {
  email: string;
  name?: string;
  studentType: "PAID" | "FREE";
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolvePublicAssetUrl(
  url: string | null | undefined,
  req: Request
): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXTAUTH_URL ||
    new URL(req.url).origin ||
    "https://lms.tradingedgefx.com"
  ).replace(/\/$/, "");
  return `${base}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const templateId =
      typeof body.templateId === "string" ? body.templateId : "dark-terminal";
    const subject =
      typeof body.subject === "string" ? body.subject.trim() : "";
    const htmlContent =
      typeof body.htmlContent === "string" ? body.htmlContent : "";
    const ctaText =
      typeof body.ctaText === "string" ? body.ctaText.trim() || null : null;
    const ctaUrl =
      typeof body.ctaUrl === "string" ? body.ctaUrl.trim() || null : null;
    const headerLogoUrl =
      body.headerLogoUrl === undefined
        ? resolvePublicAssetUrl("/announcement_logos/logo_text_white.png", req)
        : resolvePublicAssetUrl(body.headerLogoUrl, req);
    const footerLogoUrl = resolvePublicAssetUrl(body.footerLogoUrl, req);
    const targetAudience =
      typeof body.targetAudience === "string" ? body.targetAudience : "ALL";
    const rawRecipients: IncomingRecipient[] = Array.isArray(body.recipients)
      ? body.recipients
      : [];

    if (!subject || !htmlContent.trim()) {
      return NextResponse.json(
        { error: "Subject and message body are required" },
        { status: 400 }
      );
    }

    // Deduplicate incoming recipients
    const uniqueMap = new Map<string, IncomingRecipient>();
    for (const r of rawRecipients) {
      const cleanEmail =
        typeof r.email === "string" ? r.email.trim().toLowerCase() : "";
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        continue;
      }
      if (!uniqueMap.has(cleanEmail)) {
        uniqueMap.set(cleanEmail, {
          email: cleanEmail,
          name: typeof r.name === "string" ? r.name.trim() : "",
          studentType: r.studentType === "PAID" ? "PAID" : "FREE",
        });
      }
    }

    const recipients = Array.from(uniqueMap.values());
    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one valid recipient" },
        { status: 400 }
      );
    }

    const smtpUser = process.env.SMTP_EMAIL || process.env.SMTP_USER;

    if (!process.env.SMTP_HOST || !smtpUser || !process.env.SMTP_PASS) {
      return NextResponse.json(
        { error: "SMTP credentials are not configured on the server" },
        { status: 500 }
      );
    }

    const announcement = await prisma.announcement.create({
      data: {
        templateId,
        subject,
        htmlContent,
        ctaText,
        ctaUrl,
        targetAudience,
        totalRecipients: recipients.length,
        sentCount: 0,
        failedCount: 0,
        status: "SENT",
      },
    });

    const port = Number(process.env.SMTP_PORT) || 465;
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true"
        : port === 465;

    const transporter = nodemailer.createTransport({
      pool: true,
      maxConnections: 1,
      maxMessages: 100,
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: smtpUser,
        pass: process.env.SMTP_PASS,
      },
    });

    let sentCount = 0;
    let failedCount = 0;
    const recipientLogs: {
      announcementId: string;
      email: string;
      name: string | null;
      studentType: string;
      status: string;
      error: string | null;
      sentAt: Date | null;
    }[] = [];

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];
      try {
        const built = buildAnnouncementEmail({
          templateId,
          subject,
          htmlContent,
          ctaText,
          ctaUrl,
          recipientName: recipient.name || "Trader",
          recipientEmail: recipient.email,
          headerLogoUrl,
          footerLogoUrl,
        });

        const info = await transporter.sendMail({
          from: `"Trading Edge" <${smtpUser}>`,
          to: recipient.email,
          subject: built.subject,
          html: built.html,
          text: built.text,
        });

        console.log("[ANNOUNCEMENT] Sent:", {
          to: recipient.email,
          subject: built.subject,
          messageId: info.messageId,
          accepted: info.accepted,
          rejected: info.rejected,
          response: info.response,
        });

        sentCount++;
        recipientLogs.push({
          announcementId: announcement.id,
          email: recipient.email,
          name: recipient.name || null,
          studentType: recipient.studentType,
          status: "SENT",
          error: null,
          sentAt: new Date(),
        });
      } catch (sendErr) {
        failedCount++;
        const errMsg =
          sendErr instanceof Error ? sendErr.message : String(sendErr);
        console.error(`Failed sending to ${recipient.email}:`, errMsg);
        recipientLogs.push({
          announcementId: announcement.id,
          email: recipient.email,
          name: recipient.name || null,
          studentType: recipient.studentType,
          status: "FAILED",
          error: errMsg.slice(0, 500),
          sentAt: null,
        });
      }

      // Throttle 550ms between emails to respect Hostinger SMTP rate limits
      if (i < recipients.length - 1) {
        await sleep(550);
      }
    }

    transporter.close();

    const finalStatus =
      failedCount === 0 ? "SENT" : sentCount === 0 ? "FAILED" : "PARTIAL";

    await prisma.$transaction([
      prisma.announcementRecipient.createMany({
        data: recipientLogs,
      }),
      prisma.announcement.update({
        where: { id: announcement.id },
        data: {
          sentCount,
          failedCount,
          status: finalStatus,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      announcementId: announcement.id,
      totalRecipients: recipients.length,
      sentCount,
      failedCount,
      status: finalStatus,
    });
  } catch (error) {
    console.error("Send announcement error:", error);
    return NextResponse.json(
      { error: "Failed to send announcement" },
      { status: 500 }
    );
  }
}
