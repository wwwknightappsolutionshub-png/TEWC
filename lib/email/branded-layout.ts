const BRAND_PRIMARY = "#064722";
const BRAND_ACCENT = "#ce9418";

export function brandedEmailHtml(options: {
  siteName: string;
  preheader?: string;
  heading: string;
  bodyHtml: string;
  footerExtra?: string;
}): string {
  const preheader = options.preheader
    ? `<span style="display:none;max-height:0;overflow:hidden;color:transparent;">${escapeHtml(options.preheader)}</span>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f5f6f4;font-family:system-ui,-apple-system,Segoe UI,sans-serif;">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f4;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid rgb(6 71 34 / 12%);">
<tr><td style="background:${BRAND_PRIMARY};padding:20px 24px;">
<div style="width:40px;height:3px;background:${BRAND_ACCENT};border-radius:2px;margin-bottom:12px;"></div>
<span style="font-size:18px;font-weight:700;color:#ffffff;">${escapeHtml(options.siteName)}</span>
</td></tr>
<tr><td style="padding:28px 24px;color:#1a1f18;">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${BRAND_PRIMARY};">${escapeHtml(options.heading)}</h1>
<div style="font-size:15px;line-height:1.6;color:#3a4038;">${options.bodyHtml}</div>
</td></tr>
<tr><td style="padding:20px 24px;background:#f9faf8;border-top:1px solid rgb(6 71 34 / 8%);font-size:12px;line-height:1.5;color:#6a7268;">
${options.footerExtra ?? `&copy; ${new Date().getFullYear()} ${escapeHtml(options.siteName)}`}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}