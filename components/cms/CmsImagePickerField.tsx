"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { useActionFeedback } from "@/components/ActionFeedback";

export type CmsMediaOption = { id: string; url: string; alt: string };

type PickerProps = {
  label: string;
  name: string;
  mediaItems: CmsMediaOption[];
  defaultMediaId?: string;
  hint?: string;
  /** Cover-crop to 900×750 and stored as sanitized JPEG (featured insights). */
  cropFeatured?: boolean;
  largePreview?: boolean;
  className?: string;
};

function resolvePreviewSrc(item: CmsMediaOption | undefined, blobUrl: string | null): string | null {
  if (blobUrl) return blobUrl;
  if (!item?.url) return null;
  return item.url;
}

export function CmsImagePickerField({
  label,
  name,
  mediaItems,
  defaultMediaId,
  hint,
  cropFeatured,
  largePreview,
  className,
}: PickerProps) {
  const selectId = useId();
  const fileId = useId();
  const [items, setItems] = useState(mediaItems);
  const [mediaId, setMediaId] = useState(defaultMediaId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const localPreviewRef = useRef<string | null>(null);
  const { notifySuccess, notifyError } = useActionFeedback();

  useEffect(() => {
    setItems(mediaItems);
  }, [mediaItems]);

  useEffect(() => {
    setMediaId(defaultMediaId ?? "");
  }, [defaultMediaId]);

  useEffect(() => {
    return () => {
      if (localPreviewRef.current) {
        URL.revokeObjectURL(localPreviewRef.current);
      }
    };
  }, []);

  const clearLocalPreview = () => {
    if (localPreviewRef.current) {
      URL.revokeObjectURL(localPreviewRef.current);
      localPreviewRef.current = null;
    }
    setLocalPreviewUrl(null);
  };

  const selected = items.find((m) => m.id === mediaId);
  const previewSrc = resolvePreviewSrc(selected, localPreviewUrl);
  const ogPreview = largePreview ? false : !cropFeatured;
  const previewBoxClass = ogPreview
    ? `${ui.imagePickerPreviewBox} ${ui.imagePickerPreviewBoxOg}`
    : ui.imagePickerPreviewBox;
  const previewEmptyClass = ogPreview
    ? `${ui.imagePickerPreviewEmpty} ${ui.imagePickerPreviewBoxOg}`
    : ui.imagePickerPreviewEmpty;

  return (
    <div className={className ?? ui.field}>
      <label className={ui.label} htmlFor={selectId}>
        {label}
      </label>
      <input type="hidden" name={name} value={mediaId} />
      <div className={ui.imagePickerSplit}>
        <div className={ui.imagePickerControls}>
          <select
            className={ui.select}
            id={selectId}
            value={mediaId}
            onChange={(e) => {
              clearLocalPreview();
              setMediaId(e.target.value);
            }}
          >
            <option value="">None</option>
            {items.map((m) => (
              <option key={m.id} value={m.id}>
                {m.alt || m.url.split("/").pop() || m.url}
              </option>
            ))}
          </select>
          <div className={ui.filePicker}>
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
                clearLocalPreview();
                const blob = URL.createObjectURL(file);
                localPreviewRef.current = blob;
                setLocalPreviewUrl(blob);
                setBusy(true);
                setError(null);
                try {
                  const fd = new FormData();
                  fd.set("file", file);
                  fd.set("alt", file.name);
                  if (cropFeatured) fd.set("cropFeatured", "1");
                  const res = await fetch("/api/permission/media/upload", {
                    method: "POST",
                    body: fd,
                    credentials: "same-origin",
                  });
                  const data = (await res.json()) as {
                    item?: { id: string; url: string; alt: string | null };
                    error?: string;
                  };
                  if (!res.ok || !data.item) {
                    const msg = data.error ?? "Upload failed";
                    setError(msg);
                    notifyError(msg);
                    clearLocalPreview();
                    return;
                  }
                  const item = {
                    id: data.item.id,
                    url: data.item.url,
                    alt: data.item.alt ?? file.name,
                  };
                  setItems((prev) => (prev.some((p) => p.id === item.id) ? prev : [item, ...prev]));
                  setMediaId(item.id);
                  clearLocalPreview();
                  notifySuccess("Image uploaded to media library.");
                } catch {
                  setError("Upload failed");
                  notifyError("Upload failed");
                  clearLocalPreview();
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
              {busy
                ? "Saving to media library…"
                : cropFeatured
                  ? "Upload from device · validated & cropped 900×750 · max 5MB"
                  : "JPEG, PNG, WebP, GIF · max 5MB"}
            </span>
          </div>
          {mediaId || localPreviewUrl ? (
            <button
              className={ui.btnSecondary}
              type="button"
              disabled={busy}
              onClick={() => {
                clearLocalPreview();
                setMediaId("");
                setError(null);
              }}
            >
              Remove from post
            </button>
          ) : null}
          {error ? <p className={ui.alertError}>{error}</p> : null}
        </div>
        <div className={ui.imagePickerPreview}>
          {previewSrc ? (
            <div className={previewBoxClass}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={previewSrc}
                src={previewSrc}
                alt={selected?.alt || "Selected image preview"}
                onError={() => {
                  if (!localPreviewUrl) {
                    setError("Preview could not load. Save the post and refresh, or re-upload.");
                  }
                }}
              />
            </div>
          ) : (
            <div className={previewEmptyClass} aria-hidden>
              Preview
            </div>
          )}
        </div>
      </div>
      {hint ? <p className={ui.hint}>{hint}</p> : null}
    </div>
  );
}