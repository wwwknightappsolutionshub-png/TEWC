import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { getClientIpFromRequest } from "@/lib/client-ip";
import { withDb } from "@/lib/api-error";
import { enforceRateLimit, pruneRateLimitBuckets } from "@/lib/rate-limit";
import { subscribeToMailingList } from "@/lib/mailing-list/service";
import { normalizeSubscriberEmail } from "@/lib/mailing-list/tokens";
import { getSiteSettings } from "@/lib/settings";
import {
  MAILING_RATE_LIMIT,
  MAILING_SUBSCRIBE_MAX_BODY_BYTES,
  parseMailingSubscribePayload,
} from "@/lib/mailing-list/validation";
import { isCrossSiteBrowserPost } from "@/lib/security/sec-fetch";

const SUCCESS_MESSAGE =
  "Thank you, we have received your interest in joining our mailing list.";

function emailBucketKey(email: string): string {
  const normalized = normalizeSubscriberEmail(email);
  return createHash("sha256").update(`mail:${normalized}`).digest("hex").slice(0, 32);
}

function jsonSuccess() {
  return NextResponse.json({ ok: true, message: SUCCESS_MESSAGE });
}

export async function POST(request: Request) {
  return withDb(async () => {
    if (isCrossSiteBrowserPost(request)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > MAILING_SUBSCRIBE_MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    const ip = getClientIpFromRequest(request);

    const burst = await enforceRateLimit(
      ip,
      "mailing_subscribe_ip_burst",
      MAILING_RATE_LIMIT.ipBurstMax,
      MAILING_RATE_LIMIT.ipBurstWindowSec,
    );
    if (!burst.ok) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(burst.retryAfterSec) } },
      );
    }

    const ipLimit = await enforceRateLimit(
      ip,
      "mailing_subscribe_ip",
      MAILING_RATE_LIMIT.ipHourMax,
      MAILING_RATE_LIMIT.ipHourWindowSec,
    );
    if (!ipLimit.ok) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } },
      );
    }

    const json = await request.json().catch(() => null);
    const parsed = parseMailingSubscribePayload(json);
    if (parsed.kind === "honeypot") {
      return jsonSuccess();
    }
    if (parsed.kind === "too_fast" || parsed.kind === "stale_form") {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }
    if (parsed.kind === "invalid") {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    const emailLimit = await enforceRateLimit(
      emailBucketKey(parsed.email),
      "mailing_subscribe_email",
      MAILING_RATE_LIMIT.emailHourMax,
      MAILING_RATE_LIMIT.emailHourWindowSec,
    );
    if (!emailLimit.ok) {
      return NextResponse.json(
        { error: "Too many attempts for this email. Please try again later." },
        { status: 429 },
      );
    }

    void pruneRateLimitBuckets();

    const settings = await getSiteSettings();
    const consentText = `I agree to receive marketing emails from ${settings.siteName}`;
    const result = await subscribeToMailingList({
      name: parsed.name,
      email: parsed.email,
      consentText,
      consentAt: new Date(),
      signupIp: ip.slice(0, 64),
    });

    if (!result.ok) {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    return jsonSuccess();
  });
}