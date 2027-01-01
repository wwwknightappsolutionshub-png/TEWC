import {
  revalidatePath,
  revalidateTag,
  unstable_expireTag,
} from "next/cache";

/** Purge /insights and post caches after CMS publishes or unpublishes content. */
export function revalidateInsights(slug?: string | null) {
  unstable_expireTag("posts", "plug-and-play");
  revalidateTag("posts");
  revalidateTag("plug-and-play");
  revalidatePath("/insights", "page");
  revalidatePath("/insights", "layout");
  if (slug) {
    revalidatePath(`/insights/${slug}`, "page");
  }
}

export function revalidateInsightsMany(slugs: string[]) {
  revalidateInsights();
  for (const slug of slugs) {
    if (slug) revalidatePath(`/insights/${slug}`, "page");
  }
}

export function revalidatePlugAndPlay() {
  unstable_expireTag("plug-and-play");
  revalidateTag("plug-and-play");
  revalidatePath("/insights", "page");
  revalidatePath("/permission/plug-and-play");
}