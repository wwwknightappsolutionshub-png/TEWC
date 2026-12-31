import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateInsights(slug?: string | null) {
  revalidateTag("posts");
  revalidatePath("/insights");
  if (slug) revalidatePath(`/insights/${slug}`);
}

export function revalidateInsightsMany(slugs: string[]) {
  revalidateInsights();
  for (const slug of slugs) {
    if (slug) revalidatePath(`/insights/${slug}`);
  }
}