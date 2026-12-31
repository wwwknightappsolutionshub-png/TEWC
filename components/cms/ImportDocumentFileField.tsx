"use client";

import { useId, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";

export function ImportDocumentFileField({
  disabled,
  inline = false,
}: {
  disabled?: boolean;
  inline?: boolean;
}) {
  const inputId = useId();
  const labelId = `${inputId}-label`;
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <div className={inline ? ui.importFileField : ui.field}>
      <span className={inline ? ui.srOnly : ui.label} id={labelId}>
        Document
      </span>
      <div className={ui.filePicker}>
        <input
          id={inputId}
          className={ui.fileInputHidden}
          type="file"
          name="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          required
          disabled={disabled}
          aria-labelledby={labelId}
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
        <label
          className={ui.filePickerButton}
          htmlFor={inputId}
          data-disabled={disabled ? true : undefined}
        >
          Choose file
        </label>
        <span className={fileName ? ui.filePickerName : ui.filePickerNameEmpty} aria-live="polite">
          {fileName ?? "PDF or .docx"}
        </span>
      </div>
    </div>
  );
}