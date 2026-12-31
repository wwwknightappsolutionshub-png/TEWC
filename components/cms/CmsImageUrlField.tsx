"use client";

import { useId, useRef, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { useActionFeedback } from "@/components/ActionFeedback";

/** Image URL field with upload-to-media-library (stores file + DB row, sets URL). */
export function CmsImageUrlField({
  label,
  name,
  defaultUrl,
  hint,
}: {
  label: string;
  name: string;
  defaultUrl?: string;
  hint?: string;
}) {
  const fileId = useId();
  const [url, setUrl] = useState(defaultUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { notifySuccess, notifyError } = useActionFeedback();

  return (
    <div className={ui.field}>
      <label className={ui.label} htmlFor={name}>
        {label}
      </label>
      <input
        className={ui.input}
        id={name}
        name={name}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://… or upload below"
      />
      <div className={ui.filePicker} style={{ marginTop: "0.5rem" }}>
        <input
          ref={fileRef}
          id={fileId}
          className={ui.fileInputHidden}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            setError(null);
            try {
              const fd = new FormData();
              fd.set("file", file);
              fd.set("alt", file.name);
              const res = await fetch("/api/permission/media/upload", { method: "POST", body: fd });
              const data = (await res.json()) as {
                item?: { id: string; url: string };
                error?: string;
              };
              if (!res.ok || !data.item) {
                const msg = data.error ?? "Upload failed";
                setError(msg);
                notifyError(msg);
                return;
              }
              setUrl(data.item.url);
              notifySuccess("Image uploaded.");
            } catch {
              setError("Upload failed");
              notifyError("Upload failed");
            } finally {
              setBusy(false);
              if (fileRef.current) fileRef.current.value = "";
            }
          }}
        />
        <label className={ui.filePickerButton} htmlFor={fileId}>
          {busy ? "Uploading…" : "Upload image"}
        </label>
      </div>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          style={{
            marginTop: "0.5rem",
            maxWidth: "100%",
            maxHeight: 100,
            objectFit: "cover",
            borderRadius: 6,
            border: "1px solid #e2e5de",
          }}
        />
      ) : null}
      {error ? <p className={ui.alertError}>{error}</p> : null}
      {hint ? <p className={ui.hint}>{hint}</p> : null}
    </div>
  );
}