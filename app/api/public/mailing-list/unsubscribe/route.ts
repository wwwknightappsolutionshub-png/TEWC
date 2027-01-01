import { NextResponse } from "next/server";
import { withDb } from "@/lib/api-error";
import { unsubscribeBySignedLink } from "@/lib/mailing-list/service";
import { getSiteSettings } from "@/lib/settings";

export async function GET(request: Request) {
  return withDb(async () => {
    const { searchParams } = new URL(request.url);
    const sid = searchParams.get("sid") ?? "";
    const sig = searchParams.get("sig") ?? "";
    const result = await unsubscribeBySignedLink(sid, sig);
    const settings = await getSiteSettings();

    if (result === "ok" || result === "already") {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Unsubscribed</title></head>
<body style="font-family:system-ui;padding:2rem;max-width:32rem;margin:0 auto;color:#064722;">
<h1>Unsubscribed</h1>
<p>You will no longer receive marketing emails from ${escape(settings.siteName)}.</p>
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