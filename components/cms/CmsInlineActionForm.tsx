"use client";

import { useRouter } from "next/navigation";
import { useTransition, type FormHTMLAttributes, type ReactNode } from "react";
import { useActionFeedback } from "@/components/ActionFeedback";
import { runFormAction } from "@/lib/form-action-outcome";

type Props = Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "onSubmit"> & {
  action: (formData: FormData) => Promise<unknown>;
  successMessage?: string;
  confirmMessage?: string;
  children: ReactNode;
};

export function CmsInlineActionForm({
  action,
  successMessage = "Done.",
  confirmMessage,
  children,
  className,
  ...rest
}: Props) {
  const router = useRouter();
  const { notifySuccess, notifyError } = useActionFeedback();
  const [pending, startTransition] = useTransition();

  return (
    <form
      {...rest}
      className={className}
      aria-busy={pending || undefined}
      action={(formData) => {
        if (confirmMessage && !window.confirm(confirmMessage)) return;
        startTransition(async () => {
          try {
            const outcome = await runFormAction(action, formData, successMessage);
            if (outcome.ok) {
              notifySuccess(outcome.message);
              router.refresh();
            } else {
              notifyError(outcome.message);
            }
          } catch {
            /* redirect */
          }
        });
      }}
    >
      {children}
    </form>
  );
}