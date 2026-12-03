// Veritabanındaki CHECK kısıtlarının TypeScript karşılıkları ve Türkçe etiketleri.
// (01_ddl_tables.sql ile aynı olmalı)

export type RoleName = "admin" | "editor" | "viewer";
export type ItemStatus = "todo" | "in_progress" | "done" | "cancelled";
export type Priority = "low" | "medium" | "high";
export type FieldType = "text" | "number" | "date" | "checkbox" | "select";
export type SharePermission = "read" | "write";
export type MyPermission = "owner" | SharePermission;

export const ROLE_LABELS: Record<RoleName, string> = {
  admin: "Yönetici",
  editor: "Editör",
  viewer: "İzleyici",
};

export const STATUS_LABELS: Record<ItemStatus, string> = {
  todo: "Yapılacak",
  in_progress: "Devam ediyor",
  done: "Tamamlandı",
  cancelled: "İptal",
};

export const STATUS_ORDER: ItemStatus[] = ["todo", "in_progress", "done", "cancelled"];

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Düşük",
  medium: "Orta",
  high: "Yüksek",
};

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Metin",
  number: "Sayı",
  date: "Tarih",
  checkbox: "Onay kutusu",
  select: "Seçim",
};

export const PERMISSION_LABELS: Record<MyPermission, string> = {
  owner: "Sahibi",
  write: "Düzenleyebilir",
  read: "Görüntüleyebilir",
};

/** fn_collection_summary satırı (kenar çubuğu) */
export type CollectionSummary = {
  collection_id: number;
  name: string;
  description: string | null;
  color: string;
  owner_name: string;
  my_permission: MyPermission;
  item_count: number;
  open_count: number;
  done_count: number;
};

/** fn_search_items satırı (liste, arama, pano, takvim ortak) */
export type ItemRow = {
  item_id: number;
  collection_id: number;
  collection_name: string;
  collection_color: string;
  title: string;
  description: string | null;
  status: ItemStatus;
  priority: Priority;
  due_at: Date | null;
  completed_at: Date | null;
  updated_at: Date;
  tags: string[];
  checklist_total: number;
  checklist_done: number;
  matched_in: string | null;
};

/** Server action'ların ortak dönüş tipi (useActionState ile) */
export type ActionState = { error?: string; ok?: boolean } | undefined;
