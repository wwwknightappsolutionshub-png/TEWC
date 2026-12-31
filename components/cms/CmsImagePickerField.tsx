"use client";

import { useId, useRef, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { useActionFeedback } from "@/components/ActionFeedback";

export type CmsMediaOption = { id: string; url: string; alt: string };

type PickerProps = {
  label: string;
  name: string;
  mediaItems: CmsMediaOption[];
  defaultMediaId?: string;
  hint?: string;
};

export function CmsImagePickerField({ label, name, mediaItems, defaultMediaId, hint }: PickerProps) {
  const selectId = useId();
  const fileId = useId();
  const [items, setItems] = useState(mediaItems);
  const [mediaId, setMediaId] = useState(defaultMediaId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { notifySuccess, notifyError } = useActionFeedback();

  const selected = items.find((m) => m.id === mediaId);

  return (
    <div className={ui.field}>
      <label className={ui.label} htmlFor={selectId}>
        {label}
      </label>
      <input type="hidden" name={name} value={mediaId} />
      <select
        className={ui.select}
        id={selectId}
        value={mediaId}
        onChange={(e) => setMediaId(e.target.value)}
      >
        <option value="">None</option>
        {items.map((m) => (
          <option key={m.id} value={m.id}>
            {m.alt || m.url.split("/").pop() || m.url}
          </option>
        ))}
      </select>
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
                item?: { id: string; url: string; alt: string | null };
                error?: string;
              };
              if (!res.ok || !data.item) {
                const msg = data.error ?? "Upload failed";
                setError(msg);
                notifyError(msg);
                return;
              }
              const item = {
                id: data.item.id,
                url: data.item.url,
                alt: data.item.alt ?? file.name,
              };
              setItems((prev) => (prev.some((p) => p.id === item.id) ? prev : [item, ...prev]));
              setMediaId(item.id);
              notifySuccess("Image uploaded to media library.");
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
        <span className={busy ? ui.filePickerNameEmpty : ui.filePickerName}>
          {busy ? "Saving to media library…" : "JPEG, PNG, WebP, GIF · max 5MB"}
        </span>
      </div>
      {selected ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={selected.url}
          alt={selected.alt || ""}
          style={{
            marginTop: "0.5rem",
            maxWidth: "100%",
            maxHeight: 120,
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