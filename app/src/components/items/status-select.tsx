"use client";

import { useOptimistic, useTransition } from "react";
import { setItemStatusAction } from "@/actions/items";
import { STATUS_LABELS, STATUS_ORDER, type ItemStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { runAction } from "./run-action";

/** Panodaki kartlarda hızlı durum değişikliği (sp_update_item) */
export function StatusSelect({ itemId, status, className }: { itemId: number; status: ItemStatus; className?: string }) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(status);
  return (
    <select
      aria-label="Durumu değiştir"
      value={shown}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        startTransition(async () => {
          setShown(next as ItemStatus);
          await runAction(setItemStatusAction(itemId, next), `Durum: ${STATUS_LABELS[next as ItemStatus]}`);
        });
      }}
      className={cn(
        "h-7 rounded-md border border-input bg-background px-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50",
        className,
      )}
    >
      {STATUS_ORDER.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  );
}
