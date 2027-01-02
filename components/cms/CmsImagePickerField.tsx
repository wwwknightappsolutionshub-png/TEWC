"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { useActionFeedback } from "@/components/ActionFeedback";
import { MediaLibraryPickerModal } from "@/components/cms/MediaLibraryPickerModal";
import { mediaSrcFromUrl, verifyMediaUrlLoads } from "@/lib/media-src";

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
  const fileId = useId();
  const [items, setItems] = useState(mediaItems);
  const [mediaId, setMediaId] = useState(defaultMediaId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [previewCacheBust, setPreviewCacheBust] = useState(0);
  const [libraryOpen, setLibraryOpen] = useState(false);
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

  const imageItems = items.filter((m) => /\.(jpe?g|png|webp|gif)$/i.test(m.url));
  const selected = items.find((m) => m.id === mediaId);
  const ogPreview = largePreview ? false : !cropFeatured;
  const previewBoxClass = ogPreview
    ? `${ui.imagePickerPreviewBox} ${ui.imagePickerPreviewBoxOg}`
    : ui.imagePickerPreviewBox;
  const previewEmptyClass = ogPreview
    ? `${ui.imagePickerPreviewEmpty} ${ui.imagePickerPreviewBoxOg}`
    : ui.imagePickerPreviewEmpty;

  const previewSrc = localPreviewUrl
    ? localPreviewUrl
    : selected?.url
      ? mediaSrcFromUrl(selected.url, previewCacheBust || undefined)
      : null;

  const selectedLabel =
    selected?.alt || selected?.url.split("/").pop() || (mediaId ? "Selected image" : "None");

  return (
    <div className={className ?? ui.field}>
      <label className={ui.label}>{label}</label>
      <input type="hidden" name={name} value={mediaId} />
      <div className={ui.imagePickerSplit}>
        <div className={ui.imagePickerControls}>
          <p className={ui.mediaPickerSelection} title={selectedLabel}>
            {selectedLabel}
          </p>
          <div className={ui.mediaPickerActions}>
            <button
              className={ui.btnSecondary}
              type="button"
              disabled={busy}
              onClick={() => setLibraryOpen(true)}
            >
              Choose from media
            </button>
          </div>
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
                  const ok = await verifyMediaUrlLoads(item.url);
                  if (!ok) {
                    setError("Upload saved but the file is not reachable yet. Wait a moment and refresh.");
                    notifyError("Upload saved but preview failed. Try refresh in a few seconds.");
                  }
                  setItems((prev) => (prev.some((p) => p.id === item.id) ? prev : [item, ...prev]));
                  setMediaId(item.id);
                  clearLocalPreview();
                  setPreviewCacheBust(Date.now());
                  if (ok) notifySuccess("Image uploaded to media library.");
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
                setPreviewCacheBust(0);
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
      <MediaLibraryPickerModal
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        items={imageItems}
        selectedId={mediaId}
        onSelect={(id) => {
          clearLocalPreview();
          setMediaId(id);
          setPreviewCacheBust(Date.now());
          setError(null);
        }}
      />
    </div>
  );
}