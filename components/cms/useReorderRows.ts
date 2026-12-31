"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useActionFeedback } from "@/components/ActionFeedback";

export function useReorderRows<T extends { id: string }>(
  initial: T[],
  saveOrder: (orderedIds: string[]) => Promise<{ error?: string } | { ok?: boolean }>,
) {
  const [rows, setRows] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { notifySuccess, notifyError } = useActionFeedback();

  useEffect(() => {
    setRows(initial);
  }, [initial]);

  const commitOrder = useCallback(
    (next: T[]) => {
      setRows(next);
      startTransition(async () => {
        const res = await saveOrder(next.map((r) => r.id));
        if ("error" in res && res.error) {
          setMessage(res.error);
          notifyError(res.error);
          setRows(initial);
        } else {
          setMessage(null);
          notifySuccess("Order saved.");
        }
      });
    },
    [initial, notifyError, notifySuccess, saveOrder],
  );

  const onDragStart = useCallback((id: string, event: React.DragEvent) => {
    setDragId(id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  }, []);

  const onDragEnd = useCallback(() => {
    setDragId(null);
    setOverId(null);
  }, []);

  const onDragOverRow = useCallback(
    (targetId: string, event: React.DragEvent) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      if (dragId && targetId !== dragId) setOverId(targetId);
    },
    [dragId],
  );

  const onDropOnRow = useCallback(
    (targetId: string, event: React.DragEvent) => {
      event.preventDefault();
      const fromId = event.dataTransfer.getData("text/plain") || dragId;
      setDragId(null);
      setOverId(null);
      if (!fromId || fromId === targetId) return;

      const fromIndex = rows.findIndex((r) => r.id === fromId);
      const toIndex = rows.findIndex((r) => r.id === targetId);
      if (fromIndex < 0 || toIndex < 0) return;

      const next = [...rows];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      commitOrder(next);
    },
    [commitOrder, dragId, rows],
  );

  return {
    rows,
    dragId,
    overId,
    pending,
    message,
    onDragStart,
    onDragEnd,
    onDragOverRow,
    onDropOnRow,
  };
}