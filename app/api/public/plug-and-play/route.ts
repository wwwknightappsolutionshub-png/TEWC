import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { listPublishedPlugAndPlay } from "@/lib/plug-and-play";
import { withDb } from "@/lib/api-error";
import { withPublicCache } from "@/lib/api-cache";

const getItems = unstable_cache(
  () => listPublishedPlugAndPlay(),
  ["public-plug-and-play"],
  { tags: ["plug-and-play"] },
);

export async function GET() {
  return withDb(async () => {
    const items = await getItems();
    return NextResponse.json(
      {
        items: items.map((i) => ({
          id: i.id,
          title: i.title,
          subtitle: i.categoryName,
          audioUrl: i.podcastAudioUrl,
          youtubeUrl: i.podcastYoutubeUrl,
          thumbnailUrl: i.featuredImageUrl,
          coverTheme: i.coverTheme,
          postSlug: i.slug,
        })),
      },
      withPublicCache(),
    );
  });
}