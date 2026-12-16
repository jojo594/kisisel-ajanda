import { CalendarClock, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTime, isOverdue } from "@/lib/format";

/** Bitiş tarihi; gecikmişse kırmızı */
export function DueDate({ due, status, className }: { due: Date | string | null; status: string; className?: string }) {
  if (!due) return <span className="text-muted-foreground/50">–</span>;
  const late = isOverdue(due, status);
  return (
    <span
      className={cn("inline-flex items-center gap-1 whitespace-nowrap", late && "font-medium text-red-300", className)}
      title={late ? "Gecikti" : undefined}
    >
      <CalendarClock className="size-3.5" />
      {formatDateTime(due)}
    </span>
  );
}

/** Alt adım ilerlemesi: "2/5" + ince çubuk */
export function ChecklistProgress({ done, total }: { done: number; total: number }) {
  if (!total) return <span className="text-muted-foreground/50">–</span>;
  const pct = Math.round((done / total) * 100);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground" title={`${done}/${total} alt adım tamam`}>
      <ListChecks className="size-3.5" />
      <span className="tabular-nums">
        {done}/{total}
      </span>
      <span className="h-1.5 w-10 overflow-hidden rounded-full bg-muted">
        <span
          className={cn("block h-full rounded-full", pct === 100 ? "bg-emerald-400" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </span>
    </span>
  );
}
