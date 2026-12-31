"use client";

import { useEffect } from "react";
import { useActionFeedback } from "@/components/ActionFeedback";

export function PostImportFlash({ show }: { show: boolean }) {
  const { notifySuccess } = useActionFeedback();

  useEffect(() => {
    if (show) {
      notifySuccess("Document imported as a draft. Review and save when ready.");
    }
  }, [notifySuccess, show]);

  return null;
}