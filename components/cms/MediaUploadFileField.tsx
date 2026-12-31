"use client";

import { useId, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";

export function MediaUploadFileField({
  required,
  disabled,
}: {
  required?: boolean;
  disabled?: boolean;
}) {
  const inputId = useId();
  const labelId = `${inputId}-label`;
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <div className={ui.field}>
      <span className={ui.label} id={labelId}>
        File
      </span>
      <div className={ui.filePicker}>
        <input
          id={inputId}
          className={ui.fileInputHidden}
          type="file"
          name="file"
          accept="image/*"
          required={required}
          disabled={disabled}
          aria-labelledby={labelId}
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
        <label className={ui.filePickerButton} htmlFor={inputId} aria-disabled={disabled}>
          Choose image
        </label>
        <span className={fileName ? ui.filePickerName : ui.filePickerNameEmpty} aria-live="polite">
          {fileName ?? "No file selected"}
        </span>
      </div>
    </div>
  );
}