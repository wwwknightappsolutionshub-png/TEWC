import { NextResponse } from "next/server";
import { withDb } from "@/lib/api-error";
import { confirmMailingBySignedLink } from "@/lib/mailing-list/service";
import { getSiteSettings } from "@/lib/settings";

export async function GET(request: Request) {
  return withDb(async () => {
    const { searchParams } = new URL(request.url);
    const sid = searchParams.get("sid") ?? "";
    const sig = searchParams.get("sig") ?? "";
    const result = await confirmMailingBySignedLink(sid, sig);
    const settings = await getSiteSettings();

    if (result === "ok" || result === "already") {
      const message =
        result === "already"
          ? "Your subscription was already confirmed."
          : "Thank you — your subscription is confirmed.";
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Subscription confirmed</title></head>
<body style="font-family:system-ui;padding:2rem;max-width:32rem;margin:0 auto;color:#064722;">
<h1>Subscription confirmed</h1>
<p>${escape(message)} You will hear from ${escape(settings.siteName)} when we publish new insights.</p>
<p><a href="/insights">Back to insights</a></p>
</body></html>`;
      return new NextResponse(html, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    return NextResponse.json({ error: "Invalid or expired link." }, { status: 400 });
  });
}

function escape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}