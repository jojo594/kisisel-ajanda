import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PriorityBadge, StatusBadge, TagList } from "@/components/shared/item-badges";
import { cn } from "@/lib/utils";
import type { ItemRow } from "@/lib/types";
import type { FieldDef, FieldValue } from "@/components/collections/data";
import { FieldValueDisplay } from "./fields";
import { ChecklistProgress, DueDate } from "./item-meta";

type Props = {
  items: ItemRow[];
  fields: FieldDef[];
  values: Record<string, FieldValue>;
};

/** Liste görünümü: sabit kolonlar + koleksiyonun her özel alanı için bir kolon */
export function ItemTable({ items, fields, values }: Props) {
  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-48 pl-4">Başlık</TableHead>
            <TableHead>Durum</TableHead>
            <TableHead>Öncelik</TableHead>
            <TableHead>Bitiş</TableHead>
            <TableHead>Etiketler</TableHead>
            <TableHead>Alt adımlar</TableHead>
            {fields.map((f) => (
              <TableHead key={f.field_id} className={cn(f.field_type === "number" && "text-right")}>
                {f.name}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((it) => {
            const closed = it.status === "done" || it.status === "cancelled";
            return (
              <TableRow key={it.item_id} className={cn(closed && "text-muted-foreground")}>
                <TableCell className="max-w-sm pl-4 whitespace-normal wrap-anywhere">
                  <Link
                    href={`/kayitlar/${it.item_id}`}
                    className={cn(
                      "font-medium text-foreground hover:underline underline-offset-4",
                      it.status === "done" && "line-through decoration-muted-foreground/60",
                    )}
                  >
                    {it.title}
                  </Link>
                </TableCell>
                <TableCell>
                  <StatusBadge status={it.status} />
                </TableCell>
                <TableCell>
                  <PriorityBadge priority={it.priority} />
                </TableCell>
                <TableCell>
                  <DueDate due={it.due_at} status={it.status} />
                </TableCell>
                <TableCell>
                  {it.tags.length ? <TagList tags={it.tags} /> : <span className="text-muted-foreground/50">–</span>}
                </TableCell>
                <TableCell>
                  <ChecklistProgress done={it.checklist_done} total={it.checklist_total} />
                </TableCell>
                {fields.map((f) => (
                  <TableCell
                    key={f.field_id}
                    className={cn(
                      f.field_type === "number" && "text-right tabular-nums",
                      f.field_type === "text" && "max-w-xs min-w-32 whitespace-normal wrap-anywhere",
                    )}
                  >
                    <FieldValueDisplay field={f} value={values[`${it.item_id}:${f.field_id}`]} />
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
