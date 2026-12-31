"use client";

import { useState, useTransition } from "react";
import { importPostFromDocumentAction } from "@/app/actions/import-post";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { ImportDocumentFileField } from "@/components/cms/ImportDocumentFileField";
import { useActionFeedback } from "@/components/ActionFeedback";

export function ImportPostForm({
  categories,
  initialError,
}: {
  categories: { id: string; name: string }[];
  initialError?: string | null;
}) {
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [pending, startTransition] = useTransition();
  const { notifyError } = useActionFeedback();

  return (
    <form
      className={ui.importPanel}
      action={(formData) => {
        setError(null);
        startTransition(async () => {
          try {
            const res = await importPostFromDocumentAction(formData);
            if (res?.error) {
              setError(res.error);
              notifyError(res.error);
            }
          } catch {
            /* redirect to new post editor */
          }
        });
      }}
    >
      {error && (
        <p className={ui.alertError} role="alert">
          {error}
        </p>
      )}
      <div className={ui.importPanelRow}>
        <div className={ui.importPanelIntro}>
          <span className={ui.importPanelTitle}>Import draft from document</span>
          <span className={ui.importPanelHint}>
            PDF or Word (.docx). From Google Docs: <strong>File → Download</strong> as PDF or
            Microsoft Word.
          </span>
        </div>
        <ImportDocumentFileField disabled={pending} inline />
        <div className={`${ui.field} ${ui.importPanelCategory}`}>
          <label className={ui.srOnly} htmlFor="import-category">
            Category
          </label>
          <select
            className={ui.select}
            id="import-category"
            name="categoryId"
            required
            disabled={pending}
            defaultValue=""
            aria-label="Category"
          >
            <option value="" disabled>
              Category…
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <button className={ui.btnPrimary} type="submit" disabled={pending}>
          {pending ? "Importing…" : "Import as draft"}
        </button>
      </div>
    </form>
  );
}