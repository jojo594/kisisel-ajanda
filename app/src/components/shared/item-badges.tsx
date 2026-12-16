import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PRIORITY_LABELS, STATUS_LABELS, type ItemStatus, type Priority } from "@/lib/types";

const STATUS_CLASS: Record<ItemStatus, string> = {
  todo: "bg-slate-400/15 text-slate-200",
  in_progress: "bg-sky-400/15 text-sky-200",
  done: "bg-emerald-400/15 text-emerald-200",
  cancelled: "bg-slate-400/10 text-slate-300 line-through",
};

const PRIORITY_CLASS: Record<Priority, string> = {
  low: "bg-slate-400/15 text-slate-200",
  medium: "bg-amber-400/15 text-amber-200",
  high: "bg-red-400/15 text-red-200",
};

export function StatusBadge({ status, className }: { status: ItemStatus; className?: string }) {
  return <Badge className={cn(STATUS_CLASS[status], className)}>{STATUS_LABELS[status]}</Badge>;
}

export function PriorityBadge({ priority, className }: { priority: Priority; className?: string }) {
  return <Badge className={cn(PRIORITY_CLASS[priority], className)}>{PRIORITY_LABELS[priority]}</Badge>;
}

export function TagList({ tags }: { tags: string[] }) {
  if (!tags?.length) return null;
  return (
    <span className="inline-flex max-w-full flex-wrap gap-1">
      {tags.map((t) => (
        <Badge key={t} variant="outline" className="max-w-full font-normal">
          <span className="truncate">#{t}</span>
        </Badge>
      ))}
    </span>
  );
}

export function CollectionDot({ color, name }: { color: string; name?: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 text-sm text-muted-foreground">
      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      {name && <span className="min-w-0 wrap-anywhere">{name}</span>}
    </span>
  );
}
