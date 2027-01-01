import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIpFromRequest } from "@/lib/client-ip";
import { withDb } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { subscribeToMailingList } from "@/lib/mailing-list/service";
import { normalizeSubscriberEmail } from "@/lib/mailing-list/tokens";
import { getSiteSettings } from "@/lib/settings";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(255),
  consent: z.literal(true),
});

function emailBucketKey(email: string): string {
  const normalized = normalizeSubscriberEmail(email);
  return createHash("sha256").update(`mail:${normalized}`).digest("hex").slice(0, 32);
}

export async function POST(request: Request) {
  return withDb(async () => {
    const ip = getClientIpFromRequest(request);
    const ipLimit = await enforceRateLimit(ip, "mailing_subscribe_ip", 5, 3600);
    if (!ipLimit.ok) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } },
      );
    }

    const json = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    const emailLimit = await enforceRateLimit(
      emailBucketKey(parsed.data.email),
      "mailing_subscribe_email",
      5,
      3600,
    );
    if (!emailLimit.ok) {
      return NextResponse.json(
        { error: "Too many attempts for this email. Please try again later." },
        { status: 429 },
      );
    }

    const settings = await getSiteSettings();
    const consentText = `I agree to receive marketing emails from ${settings.siteName}`;
    const result = await subscribeToMailingList({
      name: parsed.data.name,
      email: parsed.data.email,
      consentText,
      consentAt: new Date(),
      signupIp: ip.slice(0, 64),
    });

    if (!result.ok) {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    const message =
      "If this address can receive mail, check your inbox for a confirmation link to complete your subscription.";
    return NextResponse.json({ ok: true, message });
  });
}