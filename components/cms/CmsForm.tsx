"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormHTMLAttributes, type ReactNode } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { useActionFeedback } from "@/components/ActionFeedback";
import { runFormAction } from "@/lib/form-action-outcome";

type Props = Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "onSubmit"> & {
  action: (formData: FormData) => Promise<unknown>;
  successMessage?: string;
  children: ReactNode;
};

export function CmsForm({
  action,
  successMessage = "Saved successfully.",
  children,
  className,
  ...rest
}: Props) {
  const router = useRouter();
  const { notifySuccess, notifyError } = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const [inlineError, setInlineError] = useState<string | null>(null);

  return (
    <form
      {...rest}
      className={className}
      aria-busy={pending || undefined}
      action={(formData) => {
        startTransition(async () => {
          setInlineError(null);
          try {
            const outcome = await runFormAction(action, formData, successMessage);
            if (outcome.ok) {
              notifySuccess(outcome.message);
              router.refresh();
            } else {
              setInlineError(outcome.message);
              notifyError(outcome.message);
            }
          } catch {
            /* redirect */
          }
        });
      }}
    >
      {inlineError ? (
        <p className={ui.alertError} role="alert">
          {inlineError}
        </p>
      ) : null}
      {children}
    </form>
  );
}