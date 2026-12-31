"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import styles from "@/components/action-feedback.module.css";

type ToastVariant = "success" | "error";

type Toast = {
  id: number;
  variant: ToastVariant;
  message: string;
};

type ActionFeedbackContextValue = {
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
};

const ActionFeedbackContext = createContext<ActionFeedbackContextValue | null>(null);

const TOAST_MS = 4500;

export function ActionFeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (variant: ToastVariant, message: string) => {
      const text = message.trim();
      if (!text) return;
      const id = ++seq.current;
      setToasts((prev) => [...prev.slice(-4), { id, variant, message: text }]);
      window.setTimeout(() => dismiss(id), TOAST_MS);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      notifySuccess: (message: string) => push("success", message),
      notifyError: (message: string) => push("error", message),
    }),
    [push],
  );

  return (
    <ActionFeedbackContext.Provider value={value}>
      {children}
      <div className={styles.viewport} aria-live="polite" aria-relevant="additions">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </div>
    </ActionFeedbackContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDismiss]);

  return (
    <p
      role={toast.variant === "error" ? "alert" : "status"}
      className={toast.variant === "error" ? `${styles.toast} ${styles.toastError}` : `${styles.toast} ${styles.toastSuccess}`}
    >
      {toast.message}
    </p>
  );
}

export function useActionFeedback(): ActionFeedbackContextValue {
  const ctx = useContext(ActionFeedbackContext);
  if (!ctx) {
    return {
      notifySuccess: () => {},
      notifyError: () => {},
    };
  }
  return ctx;
}