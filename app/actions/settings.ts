"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { siteSettings } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { sanitizePostHtml } from "@/lib/sanitize";

function optionalUrl(value: FormDataEntryValue | null): string | null {
  const v = String(value ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

export async function updateSiteSettingsAction(
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return { error: "Admin only." };

  await db
    .update(siteSettings)
    .set({
      siteName: String(formData.get("siteName") ?? ""),
      ctaLabel: String(formData.get("ctaLabel") ?? ""),
      ctaHref: String(formData.get("ctaHref") ?? ""),
      footerText: String(formData.get("footerText") ?? ""),
      footerCopyright: String(formData.get("footerCopyright") ?? "").slice(0, 300),
      insightsHeroTitle: String(formData.get("insightsHeroTitle") ?? ""),
      insightsHeroLead: String(formData.get("insightsHeroLead") ?? ""),
      insightsHeroMediaId: (() => {
        const v = String(formData.get("insightsHeroMediaId") ?? "").trim();
        return v.length > 0 ? v : null;
      })(),
      socialInstagramUrl: optionalUrl(formData.get("socialInstagramUrl")),
      socialFacebookUrl: optionalUrl(formData.get("socialFacebookUrl")),
      socialXUrl: optionalUrl(formData.get("socialXUrl")),
      privacyPolicyHtml: sanitizePostHtml(String(formData.get("privacyPolicyHtml") ?? "")),
    })
    .where(eq(siteSettings.id, 1));

  revalidatePath("/", "layout");
  revalidatePath("/insights");
  revalidatePath("/privacy");
  revalidatePath("/permission/settings");
  return { ok: true };
}