import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PRIORITY_LABELS, STATUS_LABELS, type ItemStatus, type Priority } from "@/lib/types";

const STATUS_CLASS: Record<ItemStatus, string> = {
  todo: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  in_progress: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  done: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  cancelled: "bg-zinc-100 text-zinc-500 line-through dark:bg-zinc-800",
};

const PRIORITY_CLASS: Record<Priority, string> = {
  low: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  medium: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  high: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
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
    <span className="inline-flex flex-wrap gap-1">
      {tags.map((t) => (
        <Badge key={t} variant="outline" className="font-normal">
          #{t}
        </Badge>
      ))}
    </span>
  );
}

export function CollectionDot({ color, name }: { color: string; name?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
      <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
      {name}
    </span>
  );
}
