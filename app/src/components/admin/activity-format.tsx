/** Aktivite günlüğü (activity_log) satırlarını okunur hale getirir. */

export const TABLE_LABELS: Record<string, string> = {
  users: "Kullanıcı",
  collections: "Koleksiyon",
  field_definitions: "Alan tanımı",
  items: "Kayıt",
  item_field_values: "Alan değeri",
  checklist_items: "Alt adım",
  tags: "Etiket",
  collection_shares: "Paylaşım",
};

export const ACTION_LABELS: Record<string, string> = {
  INSERT: "Ekleme",
  UPDATE: "Güncelleme",
  DELETE: "Silme",
};

export const ACTION_CLASS: Record<string, string> = {
  INSERT: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  UPDATE: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  DELETE: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
};

// Kayıt "başlığı" olarak gösterilecek kolonlar (öncelik sırasıyla)
const TITLE_KEYS = ["title", "name", "full_name", "content", "label", "email"];
// Ekleme/silmede gösterilmeyecek gürültü kolonları
const HIDDEN_KEYS = new Set(["created_at", "updated_at"]);

function formatValue(v: unknown): string {
  if (v === null || v === undefined) return "∅";
  if (typeof v === "boolean") return v ? "evet" : "hayır";
  if (typeof v === "string") {
    // ISO zaman damgası → kısa tarih
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
      return new Intl.DateTimeFormat("tr-TR", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Istanbul",
      }).format(new Date(v));
    }
    return v.length > 60 ? `${v.slice(0, 57)}…` : v;
  }
  return JSON.stringify(v);
}

export function recordTitle(details: Record<string, unknown> | null): string | null {
  if (!details) return null;
  for (const k of TITLE_KEYS) {
    const v = details[k];
    if (typeof v === "string" && v) return v;
  }
  return null;
}

export function ActivityDetails({
  action,
  details,
}: {
  action: string;
  details: Record<string, unknown> | null;
}) {
  if (!details) return <span className="text-muted-foreground">—</span>;

  if (action === "UPDATE") {
    return (
      <ul className="space-y-0.5">
        {Object.entries(details).map(([key, val]) => {
          if (Array.isArray(val) && val.length === 2) {
            return (
              <li key={key} className="break-words">
                <span className="font-mono text-xs text-muted-foreground">{key}:</span>{" "}
                <span className="text-muted-foreground line-through decoration-1">{formatValue(val[0])}</span>
                {" → "}
                <span className="font-medium">{formatValue(val[1])}</span>
              </li>
            );
          }
          // password_hash → "değişti"
          return (
            <li key={key}>
              <span className="font-mono text-xs text-muted-foreground">{key}:</span> {formatValue(val)}
            </li>
          );
        })}
      </ul>
    );
  }

  const entries = Object.entries(details).filter(([k, v]) => !HIDDEN_KEYS.has(k) && v !== null);
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5">
      {entries.map(([key, val]) => (
        <span key={key} className="break-words">
          <span className="font-mono text-xs text-muted-foreground">{key}=</span>
          {formatValue(val)}
        </span>
      ))}
    </div>
  );
}
