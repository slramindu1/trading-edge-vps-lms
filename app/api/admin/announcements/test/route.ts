import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getServerSession } from "@/lib/getServerSession";
import { buildAnnouncementEmail } from "@/lib/email-templates/announcement";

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
    const testEmail =
      typeof body.testEmail === "string" ? body.testEmail.trim() : "";
    const templateId =
      typeof body.templateId === "string" ? body.templateId : "dark-terminal";
    const subject =
      typeof body.subject === "string" ? body.subject.trim() : "";
    const htmlContent =
      typeof body.htmlContent === "string" ? body.htmlContent : "";
    const isCustom = templateId === "custom";
    const ctaText =
      !isCustom && typeof body.ctaText === "string" ? body.ctaText : undefined;
    const ctaUrl =
      !isCustom && typeof body.ctaUrl === "string" ? body.ctaUrl : undefined;
    const headerLogoUrl =
      body.headerLogoUrl === undefined
        ? resolvePublicAssetUrl("/announcement_logos/logo_text_white.png", req)
        : resolvePublicAssetUrl(body.headerLogoUrl, req);
    const footerLogoUrl = resolvePublicAssetUrl(body.footerLogoUrl, req);
    const sampleName =
      typeof body.sampleName === "string"
        ? body.sampleName
        : session.user.fname || "Trader";

    if (!testEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid test email address" },
        { status: 400 }
      );
    }

    if (!subject || !htmlContent.trim()) {
      return NextResponse.json(
        { error: "Subject and message body are required" },
        { status: 400 }
      );
    }

    if (
      !process.env.SMTP_HOST ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASS
    ) {
      return NextResponse.json(
        { error: "SMTP credentials are not configured on the server" },
        { status: 500 }
      );
    }

    const port = Number(process.env.SMTP_PORT) || 465;
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true"
        : port === 465;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const built = buildAnnouncementEmail({
      templateId,
      subject: `[TEST] ${subject}`,
      htmlContent,
      ctaText,
      ctaUrl,
      recipientName: sampleName,
      recipientEmail: testEmail,
      headerLogoUrl,
      footerLogoUrl,
    });

    await transporter.sendMail({
      from: `"Trading Edge" <${process.env.SMTP_USER}>`,
      to: testEmail,
      subject: built.subject,
      html: built.html,
      text: built.text,
    });

    return NextResponse.json({
      success: true,
      message: `Test email sent to ${testEmail}`,
    });
  } catch (error) {
    console.error("Test announcement error:", error);
    return NextResponse.json(
      { error: "Failed to send test email" },
      { status: 500 }
    );
  }
}
