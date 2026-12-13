export type EmailTemplateId =
  | "custom"
  | "dark-terminal"
  | "emerald-executive"
  | "gradient-hero"
  | "minimal-letter";

export interface AnnouncementTemplateMeta {
  id: EmailTemplateId;
  name: string;
  badge: string;
  description: string;
}

export const ANNOUNCEMENT_TEMPLATES: AnnouncementTemplateMeta[] = [
  {
    id: "custom",
    name: "Custom (Clean Header & Footer)",
    badge: "CUSTOM",
    description:
      "Clean branded Trading Edge Header, customizable message Body, and Footer.",
  },
  {
    id: "dark-terminal",
    name: "Dark Terminal (VIP Gold & Obsidian)",
    badge: "VIP DARK",
    description:
      "Obsidian header with gold bar & LIVE BRIEFING pill, dark slate body, and terminal footer.",
  },
  {
    id: "emerald-executive",
    name: "Emerald Executive (Clean Institutional)",
    badge: "INSTITUTIONAL",
    description:
      "Deep forest green header with lime accent stripe, crisp white card, and pill CTA.",
  },
  {
    id: "gradient-hero",
    name: "Modern Gradient Hero (Split Banner)",
    badge: "GRADIENT HERO",
    description:
      "Bold indigo-emerald gradient hero banner with overlapping elevated white card and dark footer.",
  },
  {
    id: "minimal-letter",
    name: "Minimalist Editorial Letter",
    badge: "EDITORIAL",
    description:
      "Clean white Substack/Stripe memo layout with 1px rules, outlined CTA, and signature footer.",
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

function getAttr(attrs: string, name: string): string {
  const re = new RegExp(`${name}=["']([^"']*)["']`, "i");
  const match = attrs.match(re);
  return match ? match[1] : "";
}

function htmlToPlainText(html: string): string {
  return html
    .replace(
      /<div\b[^>]*data-cta-button=["']true["'][^>]*>(?:<\/div>)?/gi,
      (tag) => {
        const label = getAttr(tag, "data-label");
        const url = getAttr(tag, "data-url");
        return label && url ? `\n${label}: ${url}\n` : "\n";
      }
    )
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

function transformButtonBlocks(
  rawHtml: string,
  templateId: EmailTemplateId
): string {
  const primaryPalette: Record<
    EmailTemplateId,
    { bg: string; text: string; radius: string }
  > = {
    custom: { bg: "#2563EB", text: "#FFFFFF", radius: "8px" },
    "dark-terminal": { bg: "#F59E0B", text: "#0B0F14", radius: "6px" },
    "emerald-executive": { bg: "#032911", text: "#FFFFFF", radius: "999px" },
    "gradient-hero": { bg: "#4F46E5", text: "#FFFFFF", radius: "10px" },
    "minimal-letter": { bg: "#0F172A", text: "#FFFFFF", radius: "6px" },
  };

  const isDarkTemplate = templateId === "dark-terminal";
  const primaryColors = primaryPalette[templateId];

  return rawHtml.replace(
    /<div\b([^>]*data-cta-button=["']true["'][^>]*)>(?:<\/div>)?/gi,
    (_full, attrStr: string) => {
      const label = getAttr(attrStr, "data-label").trim();
      const url = getAttr(attrStr, "data-url").trim();
      const style = getAttr(attrStr, "data-style") || "primary";
      const align = getAttr(attrStr, "data-align") === "left" ? "left" : "center";

      if (!label || !url) return "";

      let tdBg = primaryColors.bg;
      let linkColor = primaryColors.text;
      let borderCss = "";
      const radius = primaryColors.radius;

      if (style === "dark") {
        tdBg = isDarkTemplate ? "#1E293B" : "#0F172A";
        linkColor = "#FFFFFF";
        borderCss = isDarkTemplate ? "border:1px solid #334155;" : "";
      } else if (style === "outline") {
        tdBg = isDarkTemplate ? "#131920" : "#FFFFFF";
        linkColor = isDarkTemplate ? "#F8FAFC" : "#0F172A";
        borderCss = isDarkTemplate
          ? "border:2px solid #F8FAFC;"
          : "border:2px solid #0F172A;";
      }

      return `
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:20px 0;">
          <tr>
            <td align="${align}">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td bgcolor="${tdBg}" style="background-color:${tdBg};${borderCss}border-radius:${radius};">
                    <a href="${url}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:600;color:${linkColor};text-decoration:none;border-radius:${radius};">
                      ${label}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `;
    }
  );
}

function applyEmailSafeInlineStyles(rawHtml: string, isDark: boolean): string {
  const headingColor = isDark ? "#F8FAFC" : "#0F172A";
  const textColor = isDark ? "#CBD5E1" : "#334155";
  const boldColor = isDark ? "#FFFFFF" : "#0F172A";
  const linkColor = isDark ? "#F59E0B" : "#2563EB";
  const markBg = isDark ? "#451A03" : "#DBEAFE";
  const markColor = isDark ? "#FCD34D" : "#1E40AF";
  const quoteBg = isDark ? "#0F172A" : "#F8FAFC";
  const quoteBorder = isDark ? "#F59E0B" : "#2563EB";

  let html = rawHtml;
  html = html.replace(
    /<h1(\s[^>]*)?>/gi,
    `<h1 style="margin:0 0 16px 0;font-size:22px;line-height:1.3;font-weight:700;color:${headingColor};">`
  );
  html = html.replace(
    /<h2(\s[^>]*)?>/gi,
    `<h2 style="margin:20px 0 12px 0;font-size:19px;line-height:1.35;font-weight:700;color:${headingColor};">`
  );
  html = html.replace(
    /<h3(\s[^>]*)?>/gi,
    `<h3 style="margin:18px 0 10px 0;font-size:17px;line-height:1.4;font-weight:700;color:${headingColor};">`
  );
  html = html.replace(
    /<p(\s[^>]*)?>/gi,
    `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:${textColor};">`
  );
  html = html.replace(
    /<ul(\s[^>]*)?>/gi,
    `<ul style="margin:0 0 16px 0;padding-left:22px;color:${textColor};">`
  );
  html = html.replace(
    /<ol(\s[^>]*)?>/gi,
    `<ol style="margin:0 0 16px 0;padding-left:22px;color:${textColor};">`
  );
  html = html.replace(
    /<li(\s[^>]*)?>/gi,
    `<li style="margin:0 0 6px 0;font-size:15px;line-height:1.6;color:${textColor};">`
  );
  html = html.replace(
    /<strong(\s[^>]*)?>/gi,
    `<strong style="font-weight:700;color:${boldColor};">`
  );
  html = html.replace(
    /<em(\s[^>]*)?>/gi,
    '<em style="font-style:italic;">'
  );
  html = html.replace(
    /<mark(\s[^>]*)?>/gi,
    `<mark style="background-color:${markBg};color:${markColor};padding:1px 5px;border-radius:4px;">`
  );
  html = html.replace(
    /<a\s+([^>]*href=["'][^"']+["'][^>]*)>/gi,
    `<a $1 style="color:${linkColor};text-decoration:underline;font-weight:600;">`
  );
  html = html.replace(
    /<blockquote(\s[^>]*)?>/gi,
    `<blockquote style="margin:0 0 16px 0;padding:12px 16px;border-left:4px solid ${quoteBorder};background-color:${quoteBg};color:${textColor};font-size:15px;line-height:1.6;">`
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

  const resolvedHeaderLogo =
    headerLogoUrl === undefined
      ? "/announcement_logos/logo_text_white.png"
      : headerLogoUrl?.trim() || "";
  const resolvedFooterLogo = footerLogoUrl?.trim() || "";

  const activeTemplate: EmailTemplateId =
    templateId === "custom" ||
    templateId === "dark-terminal" ||
    templateId === "emerald-executive" ||
    templateId === "gradient-hero" ||
    templateId === "minimal-letter"
      ? templateId
      : "dark-terminal";

  const hasCta =
    Boolean(ctaText && ctaText.trim()) && Boolean(ctaUrl && ctaUrl.trim());
  const safeCtaText = hasCta ? escapeHtml(ctaText!.trim()) : "";
  const safeCtaUrl = hasCta ? escapeHtml(ctaUrl!.trim()) : "";

  const isDarkTemplate = activeTemplate === "dark-terminal";
  const styledBody = transformButtonBlocks(
    applyEmailSafeInlineStyles(personalizedBody, isDarkTemplate),
    activeTemplate
  );

  let html = "";

  if (activeTemplate === "custom") {
    const headerLogoHtml = resolvedHeaderLogo
      ? `<img src="${escapeHtml(resolvedHeaderLogo)}" alt="Trading Edge" width="155" style="display:inline-block;height:auto;max-width:155px;max-height:46px;object-fit:contain;border:0;margin-bottom:8px;" />`
      : `<span style="font-size:18px;font-weight:800;letter-spacing:1.5px;color:#FFFFFF;display:inline-block;margin-bottom:6px;">TRADING EDGE</span>`;
    const footerLogoHtml = resolvedFooterLogo
      ? `<div style="margin-bottom:10px;"><img src="${escapeHtml(resolvedFooterLogo)}" alt="Trading Edge" width="115" style="display:inline-block;height:auto;max-width:115px;max-height:34px;object-fit:contain;border:0;" /></div>`
      : "";

    html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${escapeHtml(personalizedSubject)}</title></head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:'Segoe UI',Arial,Helvetica,sans-serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#F1F5F9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
          <!-- Branded Header -->
          <tr>
            <td style="background-color:#0B1120;background:linear-gradient(135deg,#090D16 0%,#172554 100%);padding:26px 32px;text-align:center;">
              ${headerLogoHtml}
              <div style="font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#93C5FD;">
                Trading Edge Announcement
              </div>
            </td>
          </tr>
          <!-- Pure Message Body (No CTA Button) -->
          <tr>
            <td style="padding:32px;background-color:#FFFFFF;">
              <h2 style="margin:0 0 18px 0;font-size:20px;line-height:1.35;font-weight:700;color:#0F172A;">${escapeHtml(personalizedSubject)}</h2>
              <div style="font-size:15px;line-height:1.65;color:#334155;">${styledBody}</div>
            </td>
          </tr>
          <!-- Branded Footer -->
          <tr>
            <td style="background-color:#F8FAFC;padding:22px 32px;border-top:1px solid #E2E8F0;text-align:center;">
              ${footerLogoHtml}
              <p style="margin:0 0 6px 0;font-size:12px;font-weight:600;color:#475569;">Trading Edge FX Mentorship</p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94A3B8;">
                You are receiving this email as a registered Trading Edge member or Free Training participant.<br />
                <a href="https://tradingedgefx.com" style="color:#2563EB;text-decoration:none;">tradingedgefx.com</a> &bull; <a href="https://lms.tradingedgefx.com" style="color:#2563EB;text-decoration:none;">lms.tradingedgefx.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  } else if (activeTemplate === "dark-terminal") {
    const headerLogoHtml = resolvedHeaderLogo
      ? `<img src="${escapeHtml(resolvedHeaderLogo)}" alt="Trading Edge" width="145" style="display:block;height:auto;max-width:145px;max-height:42px;object-fit:contain;border:0;" />`
      : `<span style="font-size:16px;font-weight:800;letter-spacing:2px;color:#FFFFFF;">TRADING EDGE</span>`;
    const footerLogoHtml = resolvedFooterLogo
      ? `<div style="margin-bottom:10px;"><img src="${escapeHtml(resolvedFooterLogo)}" alt="Trading Edge" width="110" style="display:inline-block;height:auto;max-width:110px;max-height:32px;object-fit:contain;border:0;" /></div>`
      : "";
    const ctaHtml = hasCta
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:26px 0 6px 0;">
          <tr>
            <td align="left">
              <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;background-color:#F59E0B;color:#0B0F14;font-family:'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:13px 26px;border-radius:6px;letter-spacing:0.3px;">
                ${safeCtaText} &rarr;
              </a>
            </td>
          </tr>
        </table>`
      : "";

    html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${escapeHtml(personalizedSubject)}</title></head>
<body style="margin:0;padding:0;background-color:#070A0E;font-family:'Segoe UI',Arial,Helvetica,sans-serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#070A0E;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width:600px;width:100%;background-color:#131920;border:1px solid #232D3B;border-radius:12px;overflow:hidden;">
          <!-- Gold Accent Bar -->
          <tr><td style="height:4px;background-color:#F59E0B;font-size:0;line-height:0;">&nbsp;</td></tr>
          <!-- Header -->
          <tr>
            <td style="background-color:#0B0F14;padding:22px 28px;border-bottom:1px solid #232D3B;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="left" valign="middle">${headerLogoHtml}</td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background-color:#451A03;border:1px solid #F59E0B;color:#FCD34D;font-size:10px;font-weight:700;letter-spacing:1.2px;padding:4px 10px;border-radius:999px;text-transform:uppercase;">&#9679; LIVE BRIEFING</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:30px 28px;background-color:#131920;">
              <h2 style="margin:0 0 18px 0;font-size:21px;line-height:1.35;font-weight:700;color:#FFFFFF;">${escapeHtml(personalizedSubject)}</h2>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#0B0F14;border:1px solid #232D3B;border-left:3px solid #F59E0B;border-radius:8px;margin-bottom:20px;">
                <tr>
                  <td style="padding:12px 16px;font-size:12px;color:#FCD34D;font-weight:600;letter-spacing:0.3px;">
                    VIP DESK DISPATCH &bull; PREPARED FOR ${escapeHtml(safeName.toUpperCase())}
                  </td>
                </tr>
              </table>
              <div style="font-size:15px;line-height:1.65;color:#CBD5E1;">${styledBody}</div>
              ${ctaHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#0B0F14;padding:22px 28px;border-top:1px solid #232D3B;text-align:center;">
              ${footerLogoHtml}
              <p style="margin:0 0 8px 0;font-size:12px;">
                <a href="https://lms.tradingedgefx.com" style="color:#F59E0B;text-decoration:none;font-weight:600;">Dashboard</a> &nbsp;&bull;&nbsp;
                <a href="https://lms.tradingedgefx.com" style="color:#F59E0B;text-decoration:none;font-weight:600;">Live Sessions</a> &nbsp;&bull;&nbsp;
                <a href="https://tradingedgefx.com" style="color:#F59E0B;text-decoration:none;font-weight:600;">Support</a>
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#64748B;">
                Trading Edge VIP Terminal Dispatch. Educational content only — not financial advice.<br />
                Sent to your registered Trading Edge account.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  } else if (activeTemplate === "emerald-executive") {
    const headerLogoHtml = resolvedHeaderLogo
      ? `<img src="${escapeHtml(resolvedHeaderLogo)}" alt="Trading Edge" width="155" style="display:inline-block;height:auto;max-width:155px;max-height:44px;object-fit:contain;border:0;" />`
      : `<span style="font-size:18px;font-weight:800;letter-spacing:1.5px;color:#FFFFFF;">TRADING EDGE</span>`;
    const footerLogoHtml = resolvedFooterLogo
      ? `<div style="margin-bottom:10px;"><img src="${escapeHtml(resolvedFooterLogo)}" alt="Trading Edge" width="115" style="display:inline-block;height:auto;max-width:115px;max-height:34px;object-fit:contain;border:0;" /></div>`
      : "";
    const ctaHtml = hasCta
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:26px 0 6px 0;">
          <tr>
            <td align="center">
              <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;background-color:#032911;color:#FFFFFF;font-family:'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:600;text-decoration:none;padding:13px 32px;border-radius:999px;">
                ${safeCtaText}
              </a>
            </td>
          </tr>
        </table>`
      : "";

    html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${escapeHtml(personalizedSubject)}</title></head>
<body style="margin:0;padding:0;background-color:#F6F8F7;font-family:'Segoe UI',Arial,Helvetica,sans-serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#F6F8F7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #DCE4DF;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#032911;padding:26px 32px;text-align:center;">
              ${headerLogoHtml}
            </td>
          </tr>
          <!-- Lime Bottom Accent Stripe -->
          <tr><td style="height:4px;background-color:#A1F26D;font-size:0;line-height:0;">&nbsp;</td></tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px;background-color:#FFFFFF;">
              <h2 style="margin:0 0 18px 0;font-size:21px;line-height:1.35;font-weight:700;color:#032911;">${escapeHtml(personalizedSubject)}</h2>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#F4FBF0;border-left:4px solid #032911;border-radius:0 8px 8px 0;margin-bottom:20px;">
                <tr>
                  <td style="padding:12px 16px;font-size:13px;color:#032911;font-weight:600;">
                    Institutional Mentorship Notice &bull; Trading Edge FX
                  </td>
                </tr>
              </table>
              <div style="font-size:15px;line-height:1.65;color:#334155;">${styledBody}</div>
              ${ctaHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#EEF2F0;padding:22px 32px;text-align:center;border-top:1px solid #DCE4DF;">
              ${footerLogoHtml}
              <p style="margin:0 0 4px 0;font-size:12px;font-weight:700;color:#032911;">Trading Edge — Institutional Forex Mentorship</p>
              <p style="margin:0;font-size:11px;color:#64748B;">
                <a href="https://lms.tradingedgefx.com" style="color:#032911;text-decoration:underline;">lms.tradingedgefx.com</a> &bull; &copy; ${new Date().getFullYear()} Trading Edge. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  } else if (activeTemplate === "gradient-hero") {
    const headerLogoHtml = resolvedHeaderLogo
      ? `<img src="${escapeHtml(resolvedHeaderLogo)}" alt="Trading Edge" width="150" style="display:inline-block;height:auto;max-width:150px;max-height:42px;object-fit:contain;border:0;" />`
      : `<span style="font-size:17px;font-weight:800;letter-spacing:1.5px;color:#FFFFFF;">TRADING EDGE</span>`;
    const footerLogoHtml = resolvedFooterLogo
      ? `<div style="margin-bottom:10px;"><img src="${escapeHtml(resolvedFooterLogo)}" alt="Trading Edge" width="115" style="display:inline-block;height:auto;max-width:115px;max-height:34px;object-fit:contain;border:0;" /></div>`
      : "";
    const ctaHtml = hasCta
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:26px 0 6px 0;">
          <tr>
            <td align="center">
              <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;background-color:#4F46E5;background:linear-gradient(90deg,#4F46E5 0%,#059669 100%);color:#FFFFFF;font-family:'Segoe UI',Arial,sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:13px 30px;border-radius:10px;">
                ${safeCtaText}
              </a>
            </td>
          </tr>
        </table>`
      : "";

    html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${escapeHtml(personalizedSubject)}</title></head>
<body style="margin:0;padding:0;background-color:#EEF2FF;font-family:'Segoe UI',Arial,Helvetica,sans-serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#EEF2FF;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width:600px;width:100%;">
          <!-- Gradient Hero Banner -->
          <tr>
            <td style="background-color:#4F46E5;background:linear-gradient(135deg,#4F46E5 0%,#059669 100%);padding:34px 32px 46px 32px;text-align:center;border-radius:18px 18px 24px 24px;">
              <div style="display:inline-block;background-color:rgba(255,255,255,0.14);padding:8px 16px;border-radius:999px;margin-bottom:14px;">
                ${headerLogoHtml}
              </div>
              <h1 style="margin:0;font-size:23px;line-height:1.3;font-weight:700;color:#FFFFFF;">
                ${escapeHtml(personalizedSubject)}
              </h1>
            </td>
          </tr>
          <!-- Overlapping Elevated White Container -->
          <tr>
            <td style="padding:0 16px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top:-24px;background-color:#FFFFFF;border-radius:16px;border:1px solid #E2E8F0;box-shadow:0 10px 25px rgba(15,23,42,0.08);">
                <tr>
                  <td style="padding:30px 28px;font-size:15px;line-height:1.65;color:#334155;">
                    ${styledBody}
                    ${ctaHtml}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Centered Dark Slate Footer -->
          <tr>
            <td style="padding:18px 16px 0 16px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#0F172A;border-radius:14px;">
                <tr>
                  <td style="padding:22px 24px;text-align:center;">
                    ${footerLogoHtml}
                    <div style="margin-bottom:10px;">
                      <a href="https://lms.tradingedgefx.com" style="display:inline-block;background-color:#1E293B;border:1px solid #334155;color:#E2E8F0;font-size:12px;font-weight:600;text-decoration:none;padding:6px 16px;border-radius:999px;">
                        Open Student Portal &rarr;
                      </a>
                    </div>
                    <p style="margin:0;font-size:11px;color:#94A3B8;">
                      Trading Edge FX &bull; <a href="https://tradingedgefx.com" style="color:#A5B4FC;text-decoration:none;">tradingedgefx.com</a> &bull; Registered Account Notice
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  } else {
    // minimal-letter
    const headerLogoHtml = resolvedHeaderLogo
      ? `<img src="${escapeHtml(resolvedHeaderLogo)}" alt="Trading Edge" width="135" style="display:block;height:auto;max-width:135px;max-height:36px;object-fit:contain;border:0;" />`
      : `<span style="font-size:16px;font-weight:700;letter-spacing:0.5px;color:#0F172A;">Trading Edge</span>`;
    const footerLogoHtml = resolvedFooterLogo
      ? `<div style="margin-bottom:8px;"><img src="${escapeHtml(resolvedFooterLogo)}" alt="Trading Edge" width="110" style="display:block;height:auto;max-width:110px;max-height:30px;object-fit:contain;border:0;" /></div>`
      : "";
    const ctaHtml = hasCta
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:24px 0 8px 0;">
          <tr>
            <td align="left">
              <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;background-color:#FFFFFF;border:1px solid #0F172A;color:#0F172A;font-family:'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:600;text-decoration:none;padding:10px 22px;border-radius:6px;">
                ${safeCtaText} &rarr;
              </a>
            </td>
          </tr>
        </table>`
      : "";
    const todayLabel = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${escapeHtml(personalizedSubject)}</title></head>
<body style="margin:0;padding:0;background-color:#FFFFFF;font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#FFFFFF;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="580" style="max-width:580px;width:100%;background-color:#FFFFFF;">
          <!-- Minimal Header -->
          <tr>
            <td style="padding:0 0 18px 0;border-bottom:1px solid #E2E8F0;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="left" valign="middle">${headerLogoHtml}</td>
                  <td align="right" valign="middle" style="font-family:'Segoe UI',Arial,sans-serif;font-size:12px;color:#64748B;">
                    ${todayLabel}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Editorial Body -->
          <tr>
            <td style="padding:28px 0 24px 0;font-family:'Segoe UI',Arial,sans-serif;">
              <h2 style="margin:0 0 18px 0;font-size:22px;line-height:1.3;font-weight:700;color:#0F172A;letter-spacing:-0.3px;">
                ${escapeHtml(personalizedSubject)}
              </h2>
              <div style="font-size:15px;line-height:1.7;color:#334155;">${styledBody}</div>
              ${ctaHtml}
            </td>
          </tr>
          <!-- Minimal Signature Footer -->
          <tr>
            <td style="padding:20px 0 0 0;border-top:1px solid #E2E8F0;font-family:'Segoe UI',Arial,sans-serif;text-align:left;">
              ${footerLogoHtml}
              <p style="margin:0 0 6px 0;font-size:13px;font-weight:600;color:#0F172A;">
                Trading Edge Mentorship Team
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94A3B8;">
                Sent to your registered Trading Edge email. Visit <a href="https://lms.tradingedgefx.com" style="color:#475569;text-decoration:underline;">lms.tradingedgefx.com</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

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
