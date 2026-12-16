import Link from "next/link";
import { PriorityBadge, TagList } from "@/components/shared/item-badges";
import { STATUS_LABELS, type ItemRow, type ItemStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChecklistProgress, DueDate } from "./item-meta";
import { StatusSelect } from "./status-select";

const COLUMNS: { status: ItemStatus; accent: string }[] = [
  { status: "todo", accent: "bg-slate-400" },
  { status: "in_progress", accent: "bg-sky-400" },
  { status: "done", accent: "bg-emerald-400" },
];

/** Pano (kanban) görünümü: duruma göre sütunlar; iptal edilenler altta katlanır */
export function ItemBoard({ items, canWrite }: { items: ItemRow[]; canWrite: boolean }) {
  const cancelled = items.filter((i) => i.status === "cancelled");
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const colItems = items.filter((i) => i.status === col.status);
          return (
            <section key={col.status} className="flex min-w-0 flex-col gap-2 rounded-xl bg-muted/40 p-3">
              <header className="flex items-center gap-2 px-1 text-sm font-medium">
                <span className={cn("size-2 rounded-full", col.accent)} />
                {STATUS_LABELS[col.status]}
                <span className="ml-auto text-xs tabular-nums text-muted-foreground">{colItems.length}</span>
              </header>
              {colItems.length === 0 && (
                <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                  Kayıt yok
                </p>
              )}
              {colItems.map((it) => (
                <BoardCard key={it.item_id} item={it} canWrite={canWrite} />
              ))}
            </section>
          );
        })}
      </div>
      {cancelled.length > 0 && (
        <details className="rounded-xl bg-muted/40 p-3">
          <summary className="cursor-pointer px-1 text-sm font-medium text-muted-foreground">
            İptal edilenler ({cancelled.length})
          </summary>
          <div className="mt-2 grid gap-2 md:grid-cols-3">
            {cancelled.map((it) => (
              <BoardCard key={it.item_id} item={it} canWrite={canWrite} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function BoardCard({ item, canWrite }: { item: ItemRow; canWrite: boolean }) {
  return (
    <article className="flex flex-col gap-2 rounded-lg border bg-card p-3 shadow-xs transition hover:shadow-sm">
      <Link
        href={`/kayitlar/${item.item_id}`}
        className={cn(
          "text-sm font-medium leading-snug wrap-anywhere hover:underline underline-offset-4",
          (item.status === "done" || item.status === "cancelled") && "text-muted-foreground line-through",
        )}
      >
        {item.title}
      </Link>
      {item.tags.length > 0 && <TagList tags={item.tags} />}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <PriorityBadge priority={item.priority} />
        {item.due_at && <DueDate due={item.due_at} status={item.status} />}
        {item.checklist_total > 0 && <ChecklistProgress done={item.checklist_done} total={item.checklist_total} />}
      </div>
      {canWrite && (
        <div className="flex justify-end">
          <StatusSelect itemId={item.item_id} status={item.status} />
        </div>
      )}
    </article>
  );
}
