export type EmailTemplateId =
  | "live-session"
  | "market-outlook"
  | "new-lesson"
  | "official-notice";

export interface AnnouncementTemplateMeta {
  id: EmailTemplateId;
  name: string;
  badge: string;
  description: string;
  defaultSubject: string;
  defaultHtml: string;
  defaultCtaText: string;
  defaultCtaUrl: string;
}

export const ANNOUNCEMENT_TEMPLATES: AnnouncementTemplateMeta[] = [
  {
    id: "live-session",
    name: "Live Session Alert",
    badge: "LIVE SESSION",
    description:
      "High-contrast LIVE badge, Topic & Time highlight box, and primary Join button.",
    defaultSubject: "LIVE Session Tonight: Market Outlook & Q&A, {{name}}!",
    defaultHtml: `<p>Hi <strong>{{name}}</strong>,</p><p>We are going live today for our <strong>Weekly Market Outlook &amp; Live Q&amp;A Session</strong>. Bring your charts and questions!</p><ul><li><strong>Topic:</strong> Key Liquidity Zones &amp; Weekly Trade Setups</li><li><strong>Time:</strong> 8:00 PM IST</li><li><strong>Host:</strong> Trading Edge Mentorship Team</li></ul><p>Please join a few minutes early so you don&apos;t miss the opening breakdown.</p>`,
    defaultCtaText: "Join Live Session",
    defaultCtaUrl: "https://lms.tradingedgefx.com",
  },
  {
    id: "market-outlook",
    name: "Market Outlook & Breakdown",
    badge: "MARKET OUTLOOK",
    description:
      "Structured market brief with a clean key-points card and LMS Dashboard CTA.",
    defaultSubject: "Weekly Market Outlook & Key Pairs, {{name}}",
    defaultHtml: `<p>Hi <strong>{{name}}</strong>,</p><p>Here is our structured market breakdown for the upcoming trading sessions across major FX pairs and Gold:</p><ul><li><strong>EUR/USD:</strong> Watching higher-timeframe liquidity sweep before London open</li><li><strong>XAU/USD:</strong> Waiting for clean displacement &amp; structural confirmation</li><li><strong>Risk Reminder:</strong> Stick strictly to 1% max risk per setup</li></ul><p>Review the full chart markups inside your student dashboard before placing any trades.</p>`,
    defaultCtaText: "Open LMS Dashboard",
    defaultCtaUrl: "https://lms.tradingedgefx.com",
  },
  {
    id: "new-lesson",
    name: "New Lesson / Module Released",
    badge: "NEW LESSON",
    description:
      "Clean educational announcement card with lesson summary and Start Learning CTA.",
    defaultSubject: "New Lesson Released Inside Your Portal, {{name}}",
    defaultHtml: `<p>Hi <strong>{{name}}</strong>,</p><p>A brand-new training lesson has just been published inside your <strong>Trading Edge LMS</strong> account.</p><p>In this module, we break down real chart execution, entry confirmations, and trade management step-by-step so you can apply it immediately.</p><p>Log in now to watch the full lesson and update your trading journal.</p>`,
    defaultCtaText: "Start Learning",
    defaultCtaUrl: "https://lms.tradingedgefx.com",
  },
  {
    id: "official-notice",
    name: "Official Notice (Minimal)",
    badge: "OFFICIAL NOTICE",
    description:
      "Clean, simple branded announcement letter without extra promotional blocks.",
    defaultSubject: "Important Update from Trading Edge, {{name}}",
    defaultHtml: `<p>Hi <strong>{{name}}</strong>,</p><p>We are writing to share an important update regarding your Trading Edge account and upcoming schedule.</p><p>If you have any questions or need assistance, simply reply to this email and our support team will be happy to help.</p><p>Best regards,<br /><strong>Trading Edge Team</strong></p>`,
    defaultCtaText: "",
    defaultCtaUrl: "",
  },
];

interface BuildAnnouncementEmailParams {
  templateId?: EmailTemplateId | string | null;
  subject: string;
  htmlContent: string;
  ctaText?: string | null;
  ctaUrl?: string | null;
  recipientName?: string | null;
  recipientEmail?: string | null;
  headerLogoUrl?: string | null;
  footerLogoUrl?: string | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h1|h2|h3|li|tr|blockquote)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function applyEmailSafeInlineStyles(rawHtml: string): string {
  let html = rawHtml;

  html = html.replace(
    /<h1(\s[^>]*)?>/gi,
    '<h1 style="margin:0 0 16px 0;font-size:22px;line-height:1.3;font-weight:700;color:#0f172a;">'
  );
  html = html.replace(
    /<h2(\s[^>]*)?>/gi,
    '<h2 style="margin:20px 0 12px 0;font-size:19px;line-height:1.35;font-weight:700;color:#0f172a;">'
  );
  html = html.replace(
    /<h3(\s[^>]*)?>/gi,
    '<h3 style="margin:18px 0 10px 0;font-size:17px;line-height:1.4;font-weight:700;color:#0f172a;">'
  );
  html = html.replace(
    /<p(\s[^>]*)?>/gi,
    '<p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#334155;">'
  );
  html = html.replace(
    /<ul(\s[^>]*)?>/gi,
    '<ul style="margin:0 0 16px 0;padding-left:22px;color:#334155;">'
  );
  html = html.replace(
    /<ol(\s[^>]*)?>/gi,
    '<ol style="margin:0 0 16px 0;padding-left:22px;color:#334155;">'
  );
  html = html.replace(
    /<li(\s[^>]*)?>/gi,
    '<li style="margin:0 0 6px 0;font-size:15px;line-height:1.6;color:#334155;">'
  );
  html = html.replace(
    /<strong(\s[^>]*)?>/gi,
    '<strong style="font-weight:700;color:#0f172a;">'
  );
  html = html.replace(
    /<em(\s[^>]*)?>/gi,
    '<em style="font-style:italic;">'
  );
  html = html.replace(
    /<mark(\s[^>]*)?>/gi,
    '<mark style="background-color:#dbeafe;color:#1e40af;padding:1px 5px;border-radius:4px;">'
  );
  html = html.replace(
    /<a\s+([^>]*href=["'][^"']+["'][^>]*)>/gi,
    '<a $1 style="color:#2563eb;text-decoration:underline;font-weight:600;">'
  );
  html = html.replace(
    /<blockquote(\s[^>]*)?>/gi,
    '<blockquote style="margin:0 0 16px 0;padding:12px 16px;border-left:4px solid #2563eb;background-color:#f8fafc;color:#334155;font-size:15px;line-height:1.6;">'
  );

  return html;
}

export function buildAnnouncementEmail({
  templateId,
  subject,
  htmlContent,
  ctaText,
  ctaUrl,
  recipientName,
  recipientEmail,
  headerLogoUrl,
  footerLogoUrl,
}: BuildAnnouncementEmailParams): {
  subject: string;
  html: string;
  text: string;
} {
  const safeName =
    recipientName && recipientName.trim() !== ""
      ? recipientName.trim()
      : "Trader";
  const safeEmail =
    recipientEmail && recipientEmail.trim() !== ""
      ? recipientEmail.trim()
      : "";

  const personalizedSubject = subject
    .replace(/\{\{\s*name\s*\}\}/gi, safeName)
    .replace(/\{\{\s*email\s*\}\}/gi, safeEmail);
  const personalizedBody = htmlContent
    .replace(/\{\{\s*name\s*\}\}/gi, escapeHtml(safeName))
    .replace(/\{\{\s*email\s*\}\}/gi, escapeHtml(safeEmail));
  const styledBody = applyEmailSafeInlineStyles(personalizedBody);

  const hasCta =
    Boolean(ctaText && ctaText.trim()) && Boolean(ctaUrl && ctaUrl.trim());
  const safeCtaText = hasCta ? escapeHtml(ctaText!.trim()) : "";
  const safeCtaUrl = hasCta ? escapeHtml(ctaUrl!.trim()) : "";

  const resolvedHeaderLogo =
    headerLogoUrl === undefined
      ? "/announcement_logos/logo_text_white.png"
      : headerLogoUrl?.trim() || "";
  const resolvedFooterLogo = footerLogoUrl?.trim() || "";

  const headerLogoHtml = resolvedHeaderLogo
    ? `<img src="${escapeHtml(resolvedHeaderLogo)}" alt="Trading Edge" width="160" style="display:inline-block;height:auto;max-width:160px;max-height:48px;object-fit:contain;border:0;outline:none;text-decoration:none;margin-bottom:10px;" />`
    : "";

  const footerLogoHtml = resolvedFooterLogo
    ? `<div style="margin-bottom:10px;"><img src="${escapeHtml(resolvedFooterLogo)}" alt="Trading Edge" width="120" style="display:inline-block;height:auto;max-width:120px;max-height:36px;object-fit:contain;border:0;outline:none;text-decoration:none;" /></div>`
    : "";

  const activeTemplate: EmailTemplateId =
    templateId === "live-session" ||
    templateId === "market-outlook" ||
    templateId === "new-lesson" ||
    templateId === "official-notice"
      ? templateId
      : "official-notice";

  // Template-specific header badge & body accent
  let headerBadgeHtml = `<div style="font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#93c5fd;">Official Announcement</div>`;
  let bodyContentHtml = `<div style="font-size:15px;line-height:1.65;color:#334155;">${styledBody}</div>`;
  let headerBgStyle =
    "background-color:#0b1120;background:linear-gradient(135deg,#090d16 0%,#172554 100%);";

  if (activeTemplate === "live-session") {
    headerBgStyle =
      "background-color:#090d16;background:linear-gradient(135deg,#090d16 0%,#1e3a8a 100%);";
    headerBadgeHtml = `<span style="display:inline-block;background-color:#dc2626;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:4px 12px;border-radius:999px;">&#9679; LIVE SESSION</span>`;
    bodyContentHtml = `
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-left:4px solid #2563eb;border-radius:8px;margin-bottom:20px;">
        <tr>
          <td style="padding:14px 18px;">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#1d4ed8;margin-bottom:4px;">Live Mentorship Broadcast</div>
            <div style="font-size:14px;color:#1e293b;font-weight:600;">Make sure to join on time — replay &amp; Q&amp;A notes will follow in your LMS portal.</div>
          </td>
        </tr>
      </table>
      <div style="font-size:15px;line-height:1.65;color:#334155;">${styledBody}</div>
    `;
  } else if (activeTemplate === "market-outlook") {
    headerBadgeHtml = `<span style="display:inline-block;background-color:#1d4ed8;color:#dbeafe;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:4px 12px;border-radius:999px;">MARKET OUTLOOK</span>`;
    bodyContentHtml = `
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
        <tr>
          <td style="padding:20px 22px;font-size:15px;line-height:1.65;color:#334155;">
            ${styledBody}
          </td>
        </tr>
      </table>
    `;
  } else if (activeTemplate === "new-lesson") {
    headerBadgeHtml = `<span style="display:inline-block;background-color:#2563eb;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:4px 12px;border-radius:999px;">NEW MODULE RELEASED</span>`;
    bodyContentHtml = `
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="border-top:3px solid #2563eb;background-color:#f8fafc;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;border-radius:8px;">
        <tr>
          <td style="padding:20px 22px;font-size:15px;line-height:1.65;color:#334155;">
            ${styledBody}
          </td>
        </tr>
      </table>
    `;
  }

  const ctaSection = hasCta
    ? `
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:26px 0 6px 0;">
        <tr>
          <td align="center">
            <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;background-color:#2563eb;color:#ffffff;font-family:'Segoe UI',Arial,sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:13px 30px;border-radius:8px;">
              ${safeCtaText}
            </a>
          </td>
        </tr>
      </table>
    `
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(personalizedSubject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="${headerBgStyle}padding:28px 32px;text-align:center;">
              ${headerLogoHtml}
              <div>${headerBadgeHtml}</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 32px 24px 32px;background-color:#ffffff;">
              <h2 style="margin:0 0 18px 0;font-size:20px;line-height:1.35;font-weight:700;color:#0f172a;">
                ${escapeHtml(personalizedSubject)}
              </h2>
              ${bodyContentHtml}
              ${ctaSection}
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:0 32px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="border-top:1px solid #e2e8f0;height:1px;font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 32px 28px 32px;background-color:#f8fafc;text-align:center;">
              ${footerLogoHtml}
              <p style="margin:0 0 6px 0;font-size:12px;font-weight:600;color:#475569;">
                Trading Edge FX Mentorship
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94a3b8;">
                You are receiving this email as a registered Trading Edge member or Free Training participant.<br />
                <a href="https://tradingedgefx.com" style="color:#2563eb;text-decoration:none;">tradingedgefx.com</a> &bull; <a href="https://lms.tradingedgefx.com" style="color:#2563eb;text-decoration:none;">Student Portal</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const plainBody = htmlToPlainText(personalizedBody);
  const text = `${personalizedSubject}\n\n${plainBody}${
    hasCta ? `\n\n${ctaText!.trim()}: ${ctaUrl!.trim()}` : ""
  }\n\n---\nTrading Edge FX Mentorship\nhttps://tradingedgefx.com`;

  return {
    subject: personalizedSubject,
    html,
    text,
  };
}
