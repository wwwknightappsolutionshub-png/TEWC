import { notFound } from "next/navigation";
import { getPostByIdForEditor, listCategories } from "@/lib/posts";
import { listPostRevisions } from "@/lib/revisions";
import { PostImportFlash } from "@/components/cms/PostImportFlash";
import { RevisionRestoreButton } from "@/components/cms/RevisionRestoreButton";
import { listMedia } from "@/lib/media";
import { PostEditorForm } from "@/components/PostEditorForm";
import {
  formatScheduleDatetimeLocal,
  getScheduleServerNowMs,
  getScheduleTimezone,
} from "@/lib/schedule-clock";
import { cms as ui } from "../../../cms-classes";

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ imported?: string }>;
}) {
  const { id } = await params;
  const { imported } = await searchParams;
  const [post, categories, mediaItems, revisions] = await Promise.all([
    getPostByIdForEditor(id),
    listCategories(),
    listMedia(),
    listPostRevisions(id),
  ]);
  if (!post) notFound();
  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Edit post</h1>
          <p className={ui.lead}>{post.title}</p>
        </div>
      </div>
      <PostImportFlash show={imported === "1"} />
      {imported === "1" && (
        <p className={ui.alertInfo}>
          Document imported as a <strong>draft</strong>. Review formatting, then save and publish when
          ready.
        </p>
      )}
      {revisions.length > 0 && (
        <details className={ui.revisions}>
          <summary>Recent revisions ({revisions.length})</summary>
          <ul>
            {revisions.map((r) => (
              <li key={r.id}>
                {new Date(r.createdAt).toLocaleString()}{" "}
                <RevisionRestoreButton revisionId={r.id} />
              </li>
            ))}
          </ul>
        </details>
      )}
      <PostEditorForm
        scheduleServerNowMs={getScheduleServerNowMs()}
        scheduleTimezone={getScheduleTimezone()}
        defaultScheduleInput={
          post.scheduledAt
            ? formatScheduleDatetimeLocal(new Date(post.scheduledAt), getScheduleTimezone())
            : ""
        }
        post={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          categoryId: post.categoryId,
          body: post.body,
          isFeatured: post.isFeatured,
          coverType: post.coverType,
          coverTheme: post.coverTheme,
          featuredMediaId: post.featuredMediaId,
          ogMediaId: post.ogMediaId,
          metaTitle: post.metaTitle,
          metaDescription: post.metaDescription,
          status: post.status,
          scheduledAt: post.scheduledAt,
          podcastMediaId: post.podcastMediaId,
          podcastYoutubeUrl: post.podcastYoutubeUrl,
        }}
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