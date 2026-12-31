"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { siteSettings } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { normalizeFacebookPixelId, normalizeGoogleAnalyticsId } from "@/lib/tracking-ids";

function optionalCanonicalBase(value: FormDataEntryValue | null): string | null {
  const v = String(value ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

function optionalVerificationToken(value: FormDataEntryValue | null, maxLen: number): string | null {
  const v = String(value ?? "").trim();
  if (!v) return null;
  const safe = v.replace(/[^\w-]/g, "").slice(0, maxLen);
  return safe.length > 0 ? safe : null;
}

export async function updateSeoMarketingAction(
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return { error: "Admin only." };

  const gaRaw = String(formData.get("googleAnalyticsId") ?? "");
  const fbRaw = String(formData.get("facebookPixelId") ?? "");
  const gaId = normalizeGoogleAnalyticsId(gaRaw);
  const fbId = normalizeFacebookPixelId(fbRaw);
  const gaEnabled = formData.get("googleAnalyticsEnabled") === "on" && Boolean(gaId);
  const fbEnabled = formData.get("facebookPixelEnabled") === "on" && Boolean(fbId);

  const metaDescription = String(formData.get("seoDefaultMetaDescription") ?? "").trim().slice(0, 500);
  const robotsIndex = formData.get("seoRobotsIndex") !== "off";

  await db
    .update(siteSettings)
    .set({
      seoDefaultMetaDescription: metaDescription.length > 0 ? metaDescription : null,
      seoDefaultOgMediaId: (() => {
        const v = String(formData.get("seoDefaultOgMediaId") ?? "").trim();
        return v.length > 0 ? v : null;
      })(),
      seoRobotsIndex: robotsIndex,
      seoCanonicalBaseUrl: optionalCanonicalBase(formData.get("seoCanonicalBaseUrl")),
      googleSiteVerification: optionalVerificationToken(formData.get("googleSiteVerification"), 120),
      bingSiteVerification: optionalVerificationToken(formData.get("bingSiteVerification"), 120),
      googleAnalyticsId: gaId,
      googleAnalyticsEnabled: gaEnabled,
      facebookPixelId: fbId,
      facebookPixelEnabled: fbEnabled,
    })
    .where(eq(siteSettings.id, 1));

  revalidatePath("/", "layout");
  revalidatePath("/insights");
  revalidatePath("/privacy");
  revalidatePath("/permission/seo");
  return { ok: true };
}