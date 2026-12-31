"use client";

import { useRef, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { useActionFeedback } from "@/components/ActionFeedback";

export function PodcastAudioUploadField({
  onUploaded,
}: {
  onUploaded: (media: { id: string; url: string }) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { notifySuccess, notifyError } = useActionFeedback();

  return (
    <div className={ui.field}>
      <label className={ui.label}>Upload podcast audio</label>
      <input
        ref={inputRef}
        type="file"
        accept="audio/*"
        className={ui.input}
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
            const res = await fetch("/api/permission/media/audio", { method: "POST", body: fd });
            const data = (await res.json()) as { item?: { id: string; url: string }; error?: string };
            if (!res.ok || !data.item) {
              const msg = data.error ?? "Upload failed";
              setError(msg);
              notifyError(msg);
              return;
            }
            onUploaded(data.item);
            notifySuccess("Audio uploaded.");
          } catch {
            setError("Upload failed");
            notifyError("Upload failed");
          } finally {
            setBusy(false);
            if (inputRef.current) inputRef.current.value = "";
          }
        }}
      />
      {busy && <p className={ui.hint}>Uploading…</p>}
      {error && <p className={ui.alertError}>{error}</p>}
      <p className={ui.hint}>MP3, M4A, WAV, or WebM up to 50MB. Stored in media library.</p>
    </div>
  );
}