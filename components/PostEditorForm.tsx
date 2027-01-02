"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ScheduleCountdown } from "@/components/cms/ScheduleCountdown";
import { ScheduleServerClock } from "@/components/cms/ScheduleServerClock";
import { LexicalPostEditor } from "@/components/LexicalPostEditor";
import { CmsImagePickerField } from "@/components/cms/CmsImagePickerField";
import { PodcastAudioUploadField } from "@/components/cms/PodcastAudioUploadField";
import {
  publishPostAction,
  savePostAction,
  unpublishPostAction,
} from "@/app/actions/posts";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { useActionFeedback } from "@/components/ActionFeedback";
import { formatScheduleDatetimeLocal, parseScheduleDatetimeLocal } from "@/lib/schedule-clock";

const emptyLexical = JSON.stringify({
  root: {
    children: [
      {
        children: [],
        direction: null,
        format: "",
        indent: 0,
        type: "paragraph",
        version: 1,
      },
    ],
    direction: null,
    format: "",
    indent: 0,
    type: "root",
    version: 1,
  },
});

type Category = { id: string; name: string };
type MediaItem = { id: string; url: string; alt: string; mimeType: string };

export function PostEditorForm({
  post,
  categories,
  mediaItems,
  scheduleServerNowMs,
  scheduleTimezone,
  defaultScheduleInput = "",
}: {
  post?: {
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    categoryId: string;
    body: unknown;
    isFeatured: boolean;
    coverType: "image" | "illustration";
    coverTheme: string | null;
    featuredMediaId: string | null;
    ogMediaId: string | null;
    metaTitle: string | null;
    metaDescription: string | null;
    status: string;
    scheduledAt: Date | null;
    podcastMediaId: string | null;
    podcastYoutubeUrl: string | null;
  };
  categories: Category[];
  mediaItems: MediaItem[];
  scheduleServerNowMs: number;
  scheduleTimezone: string;
  defaultScheduleInput?: string;
}) {
  const router = useRouter();
  const { notifySuccess, notifyError } = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const [bodyJson, setBodyJson] = useState(
    post?.body ? JSON.stringify(post.body) : emptyLexical,
  );
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [podcastMediaId, setPodcastMediaId] = useState(post?.podcastMediaId ?? "");
  const [coverType, setCoverType] = useState<"image" | "illustration">(
    post?.coverType ?? "image",
  );

  const onBodyChange = useCallback((json: string) => {
    setBodyJson(json);
  }, []);

  const slugify = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const formRef = useRef<HTMLFormElement>(null);

  const [scheduleInput, setScheduleInput] = useState(defaultScheduleInput);

  useEffect(() => {
    setScheduleInput(defaultScheduleInput);
  }, [defaultScheduleInput]);

  const futureScheduleMs = useMemo(() => {
    if (!scheduleInput.trim()) return null;
    const parsed = parseScheduleDatetimeLocal(scheduleInput, scheduleTimezone);
    if (!parsed) return null;
    const t = parsed.getTime();
    if (t <= Date.now()) return null;
    return t;
  }, [scheduleInput, scheduleTimezone]);

  async function saveThenPublish(immediate: boolean) {
    const form = formRef.current;
    if (!form || !post) return;
    const fd = new FormData(form);
    fd.set("bodyJson", bodyJson);
    fd.set("scheduledAt", scheduleInput);
    const saveRes = await savePostAction(fd);
    if ("error" in saveRes && saveRes.error) {
      setError(saveRes.error);
      notifyError(saveRes.error);
      return;
    }
    const pubRes = await publishPostAction(post.id, {
      immediate,
      scheduledAt: scheduleInput || null,
    });
    if ("error" in pubRes && pubRes.error) {
      setError(pubRes.error);
      notifyError(pubRes.error);
      return;
    }
    setError(null);
    if ("mode" in pubRes && pubRes.mode === "scheduled") {
      notifySuccess("Post scheduled. It will go live at the set time.");
    } else {
      notifySuccess("Post published.");
    }
    router.refresh();
  }

  return (
    <form
      ref={formRef}
      className={`${ui.card} ${ui.formStack}`}
      style={{ padding: "1.25rem" }}
      action={(fd) => {
        startTransition(async () => {
          fd.set("bodyJson", bodyJson);
          const res = await savePostAction(fd);
          if ("error" in res && res.error) {
            setError(res.error);
            notifyError(res.error);
            return;
          }
          setError(null);
          notifySuccess(post ? "Post saved." : "Draft created.");
          if ("id" in res && res.id && !post) {
            router.push(`/permission/posts/${res.id}`);
          }
          router.refresh();
        });
      }}
    >
      {post && <input type="hidden" name="id" value={post.id} />}
      {post && (
        <p className={ui.statusPill}>
          Status: <strong>{post.status}</strong>
        </p>
      )}
      {post && post.status === "scheduled" && post.scheduledAt && (
        <ScheduleCountdown
          scheduledAt={new Date(post.scheduledAt).toISOString()}
          liveAtLabel={new Date(post.scheduledAt).toLocaleString()}
        />
      )}
      {post && futureScheduleMs && post.status !== "scheduled" && (
        <ScheduleCountdown
          scheduledAt={scheduleInput}
          liveAtLabel={new Date(scheduleInput).toLocaleString()}
        />
      )}
      {error && <p className={ui.alertError}>{error}</p>}

      <div className={ui.formGrid}>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="title">
            Title
          </label>
          <input
            className={ui.input}
            id="title"
            name="title"
            defaultValue={post?.title ?? ""}
            placeholder="Title"
            required
            onChange={(e) => {
              if (!post) setSlug(slugify(e.target.value));
            }}
          />
        </div>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="slug">
            Slug
          </label>
          <input
            className={ui.input}
            id="slug"
            name="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="slug"
            required
          />
        </div>
      </div>

      <div className={ui.field}>
        <label className={ui.label} htmlFor="excerpt">
          Excerpt
        </label>
        <textarea
          className={ui.textarea}
          id="excerpt"
          name="excerpt"
          defaultValue={post?.excerpt ?? ""}
          placeholder="Short summary for cards and SEO"
          required
        />
      </div>

      <div className={ui.formGrid}>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="categoryId">
            Category
          </label>
          <select
            className={ui.select}
            id="categoryId"
            name="categoryId"
            defaultValue={post?.categoryId ?? categories[0]?.id}
            required
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <label className={ui.checkboxRow}>
          <input type="checkbox" name="isFeatured" defaultChecked={post?.isFeatured} />
          Featured on insights
        </label>
      </div>

      <div className={ui.formGrid}>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="coverType">
            Cover type
          </label>
          <select
            className={ui.select}
            id="coverType"
            name="coverType"
            value={coverType}
            onChange={(e) => setCoverType(e.target.value as "image" | "illustration")}
          >
            <option value="image">Image</option>
            <option value="illustration">Illustration</option>
          </select>
        </div>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="coverTheme">
            Cover theme
          </label>
          <input
            className={ui.input}
            id="coverTheme"
            name="coverTheme"
            defaultValue={post?.coverTheme ?? ""}
            placeholder="e.g. #064722, purple"
          />
        </div>
      </div>

      {coverType === "image" ? (
        <CmsImagePickerField
          className={ui.fieldFull}
          label="Feature image"
          name="featuredMediaId"
          mediaItems={mediaItems}
          defaultMediaId={post?.featuredMediaId ?? ""}
          cropFeatured
          largePreview
          hint="Upload from your device or pick from the media library. Files are validated, cover-cropped to 900×750, stored in the media library, and linked to this post when you save."
        />
      ) : post?.featuredMediaId ? (
        <input type="hidden" name="featuredMediaId" value={post.featuredMediaId} />
      ) : null}

      <fieldset className={ui.fieldFull} style={{ border: "1px solid #e2e5de", borderRadius: 8, padding: "1rem", margin: 0 }}>
        <legend className={ui.label}>Podcast / audio</legend>
        <p className={ui.hint} style={{ marginTop: 0 }}>
          Add a hosted audio file or a YouTube link for the Plug &amp; Play carousel on /insights.
        </p>
        <input type="hidden" name="podcastMediaId" value={podcastMediaId} />
        <div className={ui.formGrid}>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="podcastMediaSelect">
              Uploaded audio
            </label>
            <select
              className={ui.select}
              id="podcastMediaSelect"
              value={podcastMediaId}
              onChange={(e) => setPodcastMediaId(e.target.value)}
            >
              <option value="">None</option>
              {mediaItems
                .filter((m) => m.mimeType.startsWith("audio/"))
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.alt || m.url}
                  </option>
                ))}
            </select>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="podcastYoutubeUrl">
              YouTube URL
            </label>
            <input
              className={ui.input}
              id="podcastYoutubeUrl"
              name="podcastYoutubeUrl"
              defaultValue={post?.podcastYoutubeUrl ?? ""}
              placeholder="https://www.youtube.com/watch?v=…"
            />
          </div>
        </div>
        {post && (
          <PodcastAudioUploadField
            onUploaded={(item) => {
              setPodcastMediaId(item.id);
            }}
          />
        )}
        {!post && (
          <p className={ui.hint}>Save the post as a draft first, then upload podcast audio.</p>
        )}
      </fieldset>

      <CmsImagePickerField
        className={ui.fieldFull}
        label="OG image"
        name="ogMediaId"
        mediaItems={mediaItems}
        defaultMediaId={post?.ogMediaId ?? ""}
        hint="Social share image; upload or pick from library."
      />

      <div className={ui.formGrid}>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="metaTitle">
            Meta title
          </label>
          <input
            className={ui.input}
            id="metaTitle"
            name="metaTitle"
            defaultValue={post?.metaTitle ?? ""}
            placeholder="Optional"
          />
        </div>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="metaDescription">
            Meta description
          </label>
          <input
            className={ui.input}
            id="metaDescription"
            name="metaDescription"
            defaultValue={post?.metaDescription ?? ""}
            placeholder="Optional"
          />
        </div>
      </div>

      <div className={ui.scheduleBlock}>
        <label className={ui.label} htmlFor="scheduledAt">
          Schedule (server time)
        </label>
        <div className={ui.scheduleField}>
          <ScheduleServerClock
            serverNowMs={scheduleServerNowMs}
            timezone={scheduleTimezone}
          />
          <input
            className={`${ui.input} ${ui.inputDatetime}`}
            type="datetime-local"
            id="scheduledAt"
            name="scheduledAt"
            value={scheduleInput}
            onChange={(e) => setScheduleInput(e.target.value)}
          />
        </div>
        <p className={ui.hint}>
          Pick a future date/time in the server clock above, then click <strong>Schedule publish</strong>{" "}
          to queue until then (cron runs every few minutes). Use <strong>Publish now</strong> to ignore
          the schedule.
        </p>
      </div>

      <LexicalPostEditor
        initialStateJson={bodyJson}
        onChange={(json) => onBodyChange(json)}
        imageUrls={mediaItems.map((m) => ({ url: m.url, alt: m.alt }))}
      />

      <div className={ui.actions}>
        <button className={ui.btnSecondary} type="submit" disabled={pending}>
          Save draft
        </button>
        {post && (
          <>
            <button
              className={ui.btnPrimary}
              type="button"
              disabled={pending}
              onClick={() => startTransition(() => saveThenPublish(false))}
            >
              {futureScheduleMs ? "Schedule publish" : "Publish"}
            </button>
            {(futureScheduleMs || post.status === "scheduled") && (
              <button
                className={ui.btnSecondary}
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => saveThenPublish(true))}
              >
                Publish now
              </button>
            )}
            {post.status === "published" && (
              <button
                className={ui.btnSecondary}
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await unpublishPostAction(post.id);
                    if ("error" in res && res.error) {
                      setError(res.error);
                      notifyError(res.error);
                      return;
                    }
                    setError(null);
                    notifySuccess("Post unpublished.");
                    router.refresh();
                  })
                }
              >
                Unpublish
              </button>
            )}
            <a className={ui.linkQuiet} href={`/permission/posts/${post.id}/preview`}>
              Full layout preview
            </a>
          </>
        )}
      </div>
    </form>
  );
}