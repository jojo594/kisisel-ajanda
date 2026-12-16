import Link from "next/link";
import { CalendarClock, ListChecks } from "lucide-react";
import type { ItemRow } from "@/lib/types";
import { formatDateTime, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { CollectionDot, PriorityBadge, StatusBadge, TagList } from "@/components/shared/item-badges";
import { Highlight } from "@/components/search/highlight";
import { CompleteButton } from "./action-buttons";
import { relativeDue } from "./helpers";

/**
 * Tek bir kayıt satırı (fn_search_items satırı). Pano ve arama ekranları ortak kullanır.
 */
export function ItemRowView({
  item,
  canWrite,
  query,
  showStatus = false,
  showMatched = false,
  showDescription = false,
}: {
  item: ItemRow;
  canWrite: boolean;
  query?: string | null;
  showStatus?: boolean;
  showMatched?: boolean;
  showDescription?: boolean;
}) {
  const open = item.status === "todo" || item.status === "in_progress";
  const overdue = isOverdue(item.due_at, item.status);
  const finished = item.status === "done" || item.status === "cancelled";

  return (
    <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link
            href={`/kayitlar/${item.item_id}`}
            className={cn(
              "min-w-0 font-medium wrap-anywhere hover:underline underline-offset-4",
              finished && "text-muted-foreground line-through",
            )}
          >
            <Highlight text={item.title} query={query} />
          </Link>
          {showStatus && <StatusBadge status={item.status} />}
          <PriorityBadge priority={item.priority} />
          {showMatched && item.matched_in && (
            <Badge variant="secondary" className="font-normal">
              bulundu: {item.matched_in}
            </Badge>
          )}
        </div>

        {showDescription && item.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground wrap-anywhere">
            <Highlight text={item.description} query={query} />
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <Link href={`/koleksiyon/${item.collection_id}`} className="max-w-full hover:text-foreground">
            <CollectionDot color={item.collection_color} name={item.collection_name} />
          </Link>
          {item.due_at && (
            <span
              className={cn("inline-flex items-center gap-1", overdue && "font-medium text-red-300")}
              title={formatDateTime(item.due_at)}
            >
              <CalendarClock className="size-3.5" />
              {open ? relativeDue(item.due_at) : formatDateTime(item.due_at)}
            </span>
          )}
          {item.checklist_total > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-1",
                item.checklist_done === item.checklist_total && "text-emerald-300",
              )}
            >
              <ListChecks className="size-3.5" />
              {item.checklist_done}/{item.checklist_total}
            </span>
          )}
          <TagList tags={item.tags} />
        </div>
      </div>

      {open && canWrite && (
        <div className="shrink-0">
          <CompleteButton itemId={item.item_id} title={item.title} />
        </div>
      )}
    </li>
  );
}
