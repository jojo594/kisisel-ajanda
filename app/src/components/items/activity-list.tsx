import { formatDateTime } from "@/lib/format";
import { PRIORITY_LABELS, STATUS_LABELS, type ItemStatus, type Priority } from "@/lib/types";
import type { ActivityRow } from "@/components/collections/data";

const ITEM_COLUMN_LABELS: Record<string, string> = {
  title: "başlık",
  description: "açıklama",
  status: "durum",
  priority: "öncelik",
  due_at: "bitiş",
};

function show(col: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "boş";
  if (col === "status") return STATUS_LABELS[v as ItemStatus] ?? String(v);
  if (col === "priority") return PRIORITY_LABELS[v as Priority] ?? String(v);
  if (col === "due_at") return formatDateTime(String(v));
  const s = String(v);
  return s.length > 40 ? `${s.slice(0, 40)}…` : s;
}

/** activity_log satırını Türkçe bir cümleye çevirir */
function describe(row: ActivityRow, fieldNames: Record<number, string>): string {
  const d = (row.details ?? {}) as Record<string, unknown>;
  if (row.table_name === "items") {
    if (row.action === "INSERT") return "kaydı oluşturdu";
    if (row.action === "DELETE") return "kaydı sildi";
    const parts = Object.entries(d)
      .filter(([col]) => col in ITEM_COLUMN_LABELS)
      .map(([col, pair]) => {
        const [oldV, newV] = Array.isArray(pair) ? pair : [null, pair];
        return col === "description"
          ? "açıklamayı değiştirdi"
          : `${ITEM_COLUMN_LABELS[col]}: ${show(col, oldV)} → ${show(col, newV)}`;
      });
    return parts.length ? parts.join(", ") : "kaydı güncelledi";
  }
  if (row.table_name === "checklist_items") {
    const content = typeof d.content === "string" ? `“${d.content}”` : "";
    if (row.action === "INSERT") return `alt adım ekledi ${content}`;
    if (row.action === "DELETE") return `alt adım sildi ${content}`;
    const done = Array.isArray(d.is_done) ? d.is_done[1] : undefined;
    if (done === true) return "bir alt adımı işaretledi";
    if (done === false) return "bir alt adımın işaretini kaldırdı";
    return "alt adımı güncelledi";
  }
  // item_field_values: record_id = "item_id:field_id"
  const fieldId = Number(row.record_id.split(":")[1]);
  const name = fieldNames[fieldId] ? `“${fieldNames[fieldId]}”` : "özel alan";
  if (row.action === "DELETE") return `${name} değerini temizledi`;
  return `${name} değerini ${row.action === "INSERT" ? "girdi" : "değiştirdi"}`;
}

export function ActivityList({ rows, fieldNames }: { rows: ActivityRow[]; fieldNames: Record<number, string> }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Kayıt yok.</p>;
  return (
    <ol className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.log_id} className="border-l-2 pl-3 text-xs leading-relaxed">
          <span className="font-medium text-foreground">{r.user_name ?? "Sistem"}</span>{" "}
          <span className="text-muted-foreground">{describe(r, fieldNames)}</span>
          <div className="text-muted-foreground/70">{formatDateTime(r.changed_at)}</div>
        </li>
      ))}
    </ol>
  );
}
