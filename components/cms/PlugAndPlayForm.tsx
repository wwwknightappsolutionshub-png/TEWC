"use client";

import Link from "next/link";
import { savePlugAndPlayAndRedirectAction } from "@/app/actions/plug-and-play";
import { CmsForm } from "@/components/cms/CmsForm";
import { CmsImageUrlField } from "@/components/cms/CmsImageUrlField";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";

type PostOption = { id: string; title: string };

export function PlugAndPlayForm({
  item,
  posts,
}: {
  item?: {
    id: string;
    title: string;
    subtitle: string | null;
    audioUrl: string;
    youtubeUrl: string | null;
    thumbnailUrl: string | null;
    coverTheme: string | null;
    postId: string | null;
    sortOrder: number;
    isPublished: boolean;
  };
  posts: PostOption[];
}) {
  return (
    <CmsForm
      className={`${ui.card} ${ui.formStack}`}
      style={{ padding: "1.25rem", maxWidth: 720 }}
      action={savePlugAndPlayAndRedirectAction}
      successMessage="Plug & Play item saved."
    >
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className={ui.field}>
        <label className={ui.label} htmlFor="title">
          Title
        </label>
        <input className={ui.input} id="title" name="title" defaultValue={item?.title ?? ""} required />
      </div>
      <div className={ui.field}>
        <label className={ui.label} htmlFor="subtitle">
          Subtitle / topic label
        </label>
        <input
          className={ui.input}
          id="subtitle"
          name="subtitle"
          defaultValue={item?.subtitle ?? ""}
          placeholder="e.g. Tax, Business"
        />
      </div>
      <div className={ui.field}>
        <label className={ui.label} htmlFor="audioUrl">
          Audio URL (MP3)
        </label>
        <input
          className={ui.input}
          id="audioUrl"
          name="audioUrl"
          type="url"
          defaultValue={item?.audioUrl ?? ""}
          required
          placeholder="https://…"
        />
      </div>
      <div className={ui.field}>
        <label className={ui.label} htmlFor="youtubeUrl">
          YouTube URL (optional)
        </label>
        <input
          className={ui.input}
          id="youtubeUrl"
          name="youtubeUrl"
          defaultValue={item?.youtubeUrl ?? ""}
          placeholder="https://www.youtube.com/watch?v=…"
        />
      </div>
      <div className={ui.formGrid}>
        <CmsImageUrlField
          label="Thumbnail image"
          name="thumbnailUrl"
          defaultUrl={item?.thumbnailUrl ?? ""}
          hint="Upload stores in Media and fills this URL, or paste an external URL."
        />
        <div className={ui.field}>
          <label className={ui.label} htmlFor="coverTheme">
            Cover colour (if no thumbnail)
          </label>
          <input
            className={ui.input}
            id="coverTheme"
            name="coverTheme"
            defaultValue={item?.coverTheme ?? "#064722"}
          />
        </div>
      </div>
      <div className={ui.formGrid}>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="postId">
            Link to insight article (optional)
          </label>
          <select className={ui.select} id="postId" name="postId" defaultValue={item?.postId ?? ""}>
            <option value="">None</option>
            {posts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="sortOrder">
            Sort order
          </label>
          <input
            className={ui.input}
            id="sortOrder"
            name="sortOrder"
            type="number"
            min={0}
            defaultValue={item?.sortOrder ?? 0}
          />
        </div>
      </div>
      <label className={ui.label} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <input
          type="checkbox"
          name="isPublished"
          value="true"
          defaultChecked={item?.isPublished ?? true}
        />
        Published on /insights
      </label>
      <div className={ui.actions}>
        <button className={ui.btnPrimary} type="submit">
          Save episode
        </button>
        <Link className={ui.btnSecondary} href="/permission/plug-and-play">
          Cancel
        </Link>
      </div>
    </CmsForm>
  );
}