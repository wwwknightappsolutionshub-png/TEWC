"use client";

import { useEffect, useRef } from "react";
import type { CmsMediaOption } from "@/components/cms/CmsImagePickerField";
import { mediaSrcFromUrl } from "@/lib/media-src";
import styles from "@/components/cms/media-library-modal.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  items: CmsMediaOption[];
  selectedId: string;
  onSelect: (id: string) => void;
};

export function MediaLibraryPickerModal({
  open,
  onClose,
  items,
  selectedId,
  onSelect,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <header className={styles.head}>
          <h2 className={styles.title}>Media library</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className={styles.body}>
          {items.length === 0 ? (
            <p className={styles.empty}>No images yet. Upload one below, then open this picker again.</p>
          ) : (
            <ul className={styles.grid}>
              {items.map((m) => (
                <li key={m.id} className={styles.gridItem}>
                  <button
                    type="button"
                    className={`${styles.card} ${m.id === selectedId ? styles.cardSelected : ""}`}
                    onClick={() => {
                      onSelect(m.id);
                      onClose();
                    }}
                  >
                    <span className={styles.thumbWrap}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className={styles.thumb}
                        src={mediaSrcFromUrl(m.url)}
                        alt={m.alt || ""}
                        loading="lazy"
                        width={300}
                        height={300}
                      />
                    </span>
                    <p className={styles.caption}>{m.alt || m.url.split("/").pop()}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}