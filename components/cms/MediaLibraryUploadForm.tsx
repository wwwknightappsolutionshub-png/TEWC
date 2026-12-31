"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { useActionFeedback } from "@/components/ActionFeedback";
import { MediaUploadFileField } from "@/components/cms/MediaUploadFileField";

export function MediaLibraryUploadForm() {
  const router = useRouter();
  const { notifySuccess, notifyError } = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const [inlineError, setInlineError] = useState<string | null>(null);

  return (
    <form
      className={ui.mediaUpload}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        setInlineError(null);
        startTransition(async () => {
          try {
            const res = await fetch("/api/permission/media/upload", { method: "POST", body: fd });
            const data = (await res.json()) as { item?: unknown; error?: string };
            if (!res.ok || !data.item) {
              const msg = data.error ?? "Upload failed.";
              setInlineError(msg);
              notifyError(msg);
              return;
            }
            notifySuccess("Image uploaded.");
            form.reset();
            router.refresh();
          } catch {
            const msg = "Upload failed. Check your connection and try again.";
            setInlineError(msg);
            notifyError(msg);
          }
        });
      }}
    >
      {inlineError ? (
        <p className={ui.alertError} role="alert" style={{ flex: "1 1 100%" }}>
          {inlineError}
        </p>
      ) : null}
      <MediaUploadFileField required disabled={pending} />
      <div className={ui.field} style={{ flex: 1, minWidth: "12rem" }}>
        <label className={ui.label} htmlFor="media-alt">
          Alt text
        </label>
        <input
          className={ui.input}
          id="media-alt"
          name="alt"
          placeholder="Describe the image"
          disabled={pending}
        />
      </div>
      <button className={ui.btnPrimary} type="submit" disabled={pending}>
        {pending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}