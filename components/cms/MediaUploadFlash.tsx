"use client";

import { useEffect } from "react";
import { useActionFeedback } from "@/components/ActionFeedback";

export function MediaUploadFlash({ uploaded, error }: { uploaded?: boolean; error?: string }) {
  const { notifySuccess, notifyError } = useActionFeedback();

  useEffect(() => {
    if (uploaded) notifySuccess("Image uploaded.");
  }, [uploaded, notifySuccess]);

  useEffect(() => {
    if (error === "size") notifyError("Max upload size is 5MB.");
    if (error === "type") notifyError("Only JPEG, PNG, WebP, and GIF images are allowed.");
  }, [error, notifyError]);

  return null;
}