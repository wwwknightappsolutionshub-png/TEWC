import { desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";
import { deleteMediaAction } from "@/app/actions/media";
import { CmsInlineActionForm } from "@/components/cms/CmsInlineActionForm";
import { MediaLibraryUploadForm } from "@/components/cms/MediaLibraryUploadForm";
import { MediaUploadFlash } from "@/components/cms/MediaUploadFlash";
import { getSessionUser } from "@/lib/auth";
import { cms as ui } from "../../cms-classes";

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; uploaded?: string }>;
}) {
  const user = await getSessionUser();
  const { error, uploaded } = await searchParams;
  const rows = await db.select().from(media).orderBy(desc(media.createdAt));

  return (
    <div className={ui.page}>
      <MediaUploadFlash uploaded={uploaded === "1"} error={error} />
      <div className={ui.pageHeader}>
        <div>
          <h1>Media</h1>
          <p className={ui.lead}>Upload images for posts and covers (max 5MB).</p>
        </div>
      </div>

      {error === "size" && (
        <p className={ui.alertError} role="alert">
          Max upload size is 5MB.
        </p>
      )}
      {error === "type" && (
        <p className={ui.alertError} role="alert">
          Only JPEG, PNG, WebP, and GIF images are allowed.
        </p>
      )}

      <MediaLibraryUploadForm />

      <ul className={ui.mediaGrid}>
        {rows.map((m) => (
          <li key={m.id} className={ui.mediaCard}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={ui.mediaThumb} src={m.url} alt={m.alt || ""} />
            <a className={ui.linkQuiet} href={m.url}>
              Open
            </a>
            <p className={ui.mediaMeta}>{m.alt || "No alt text"}</p>
            {user?.role === "admin" && (
              <CmsInlineActionForm
                className={ui.inlineForm}
                action={(fd) => deleteMediaAction(m.id, fd)}
                successMessage="Media deleted."
                confirmMessage="Delete this file?"
              >
                <button className={ui.btnDanger} type="submit">
                  Delete
                </button>
              </CmsInlineActionForm>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}