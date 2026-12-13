interface BuildAnnouncementEmailParams {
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

function applyEmailSafeInlineStyles(rawHtml: string): string {
  let html = rawHtml;

  // Headings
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

  // Paragraphs
  html = html.replace(
    /<p(\s[^>]*)?>/gi,
    '<p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#334155;">'
  );

  // Lists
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

  // Bold / Italic
  html = html.replace(
    /<strong(\s[^>]*)?>/gi,
    '<strong style="font-weight:700;color:#0f172a;">'
  );
  html = html.replace(
    /<em(\s[^>]*)?>/gi,
    '<em style="font-style:italic;">'
  );

  // Highlight / Mark
  html = html.replace(
    /<mark(\s[^>]*)?>/gi,
    '<mark style="background-color:#dbeafe;color:#1e40af;padding:1px 5px;border-radius:4px;">'
  );

  // Links (preserve href)
  html = html.replace(
    /<a\s+([^>]*href=["'][^"']+["'][^>]*)>/gi,
    '<a $1 style="color:#2563eb;text-decoration:underline;font-weight:600;">'
  );

  // Blockquotes
  html = html.replace(
    /<blockquote(\s[^>]*)?>/gi,
    '<blockquote style="margin:0 0 16px 0;padding:12px 16px;border-left:4px solid #2563eb;background-color:#f8fafc;color:#334155;font-size:15px;line-height:1.6;">'
  );

  return html;
}

export function buildAnnouncementEmail({
  subject,
  htmlContent,
  ctaText,
  ctaUrl,
  recipientName,
  recipientEmail,
  headerLogoUrl,
  footerLogoUrl,
}: BuildAnnouncementEmailParams): { subject: string; html: string } {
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

  const ctaSection = hasCta
    ? `
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:24px 0 8px 0;">
        <tr>
          <td align="center">
            <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;background-color:#2563eb;color:#ffffff;font-family:'Segoe UI',Arial,sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:13px 28px;border-radius:8px;">
              ${safeCtaText}
            </a>
          </td>
        </tr>
      </table>
    `
    : "";

  const resolvedHeaderLogo =
    headerLogoUrl === undefined
      ? "/announcement_logos/logo_text_white.png"
      : headerLogoUrl?.trim() || "";
  const resolvedFooterLogo = footerLogoUrl?.trim() || "";

  const headerLogoHtml = resolvedHeaderLogo
    ? `<img src="${escapeHtml(resolvedHeaderLogo)}" alt="Trading Edge" width="160" style="display:inline-block;height:auto;max-width:160px;max-height:48px;object-fit:contain;border:0;outline:none;text-decoration:none;margin-bottom:8px;" />`
    : "";

  const footerLogoHtml = resolvedFooterLogo
    ? `<div style="margin-bottom:10px;"><img src="${escapeHtml(resolvedFooterLogo)}" alt="Trading Edge" width="120" style="display:inline-block;height:auto;max-width:120px;max-height:36px;object-fit:contain;border:0;outline:none;text-decoration:none;" /></div>`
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
            <td style="background-color:#0b1120;background:linear-gradient(135deg,#090d16 0%,#172554 100%);padding:26px 32px;text-align:center;">
              ${headerLogoHtml}
              <div style="font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#93c5fd;">
                Official Announcement
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 32px 24px 32px;background-color:#ffffff;">
              <h2 style="margin:0 0 18px 0;font-size:20px;line-height:1.35;font-weight:700;color:#0f172a;">
                ${escapeHtml(personalizedSubject)}
              </h2>
              <div style="font-size:15px;line-height:1.65;color:#334155;">
                ${styledBody}
              </div>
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

  return {
    subject: personalizedSubject,
    html,
  };
}
