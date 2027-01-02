import { listCategories } from "@/lib/posts";
import { listMedia } from "@/lib/media";
import { PostEditorForm } from "@/components/PostEditorForm";
import { getScheduleServerNowMs, getScheduleTimezone } from "@/lib/schedule-clock";
import { cms as ui } from "../../../cms-classes";

export default async function NewPostPage() {
  const [categories, mediaItems] = await Promise.all([listCategories(), listMedia()]);
  if (!categories.length) {
    return (
      <div className={ui.page}>
        <p className={ui.alertInfo}>Add at least one category before creating posts.</p>
      </div>
    );
  }
  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1>New post</h1>
          <p className={ui.lead}>Save as draft, then publish when the body is ready.</p>
        </div>
      </div>
      <PostEditorForm
        scheduleServerNowMs={getScheduleServerNowMs()}
        scheduleTimezone={getScheduleTimezone()}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        mediaItems={mediaItems.map((m) => ({
          id: m.id,
          url: m.url,
          alt: m.alt,
          mimeType: m.mimeType,
        }))}
      />
    </div>
  );
}