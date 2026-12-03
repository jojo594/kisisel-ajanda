import "server-only";
import { query, queryOne } from "@/lib/db";
import type { CollectionSummary, FieldType, ItemRow, ItemStatus, Priority } from "@/lib/types";

/**
 * Koleksiyon / alan / kayıt okumaları.
 * Her sorgu yetki kontrollüdür: fn_collection_summary sadece görülebilen koleksiyonları,
 * diğerleri fn_can_read(kullanıcı, koleksiyon) koşuluyla satır döndürür.
 */

export type SelectOption = { option_no: number; label: string };

export type FieldDef = {
  field_id: number;
  collection_id: number;
  name: string;
  field_type: FieldType;
  is_required: boolean;
  position: number;
  options: SelectOption[];
};

export type FieldValue = {
  item_id: number;
  field_id: number;
  value_text: string | null;
  value_number: number | null;
  value_date: string | null;
  value_bool: boolean | null;
  option_no: number | null;
};

/** Kullanıcının görebildiği tek koleksiyon (yoksa null → notFound) */
export async function getCollection(userId: number, collectionId: number) {
  if (!Number.isSafeInteger(collectionId)) return null;
  return queryOne<CollectionSummary>(
    "SELECT * FROM fn_collection_summary($1) WHERE collection_id = $2",
    [userId, collectionId],
  );
}

/** Koleksiyonun özel alanları + seçim seçenekleri (okuma yetkisi şart) */
export async function getFields(userId: number, collectionId: number) {
  return query<FieldDef>(
    `SELECT f.field_id, f.collection_id, f.name, f.field_type, f.is_required, f.position,
            coalesce(
              (SELECT json_agg(json_build_object('option_no', o.option_no, 'label', o.label)
                               ORDER BY o.option_no)
               FROM select_options o WHERE o.field_id = f.field_id),
              '[]'::json) AS options
     FROM field_definitions f
     WHERE f.collection_id = $1
       AND fn_can_read($2, f.collection_id)
     ORDER BY f.position, f.field_id`,
    [collectionId, userId],
  );
}

/** Koleksiyondaki tüm kayıtların özel alan değerleri */
export async function getCollectionFieldValues(userId: number, collectionId: number) {
  return query<FieldValue>(
    `SELECT v.item_id, v.field_id, v.value_text, v.value_number, v.value_date, v.value_bool, v.option_no
     FROM item_field_values v
     JOIN items i ON i.item_id = v.item_id
     WHERE i.collection_id = $1
       AND fn_can_read($2, i.collection_id)`,
    [collectionId, userId],
  );
}

/** Koleksiyonun kayıtları (fn_search_items: etiketler + alt adım sayaçları dahil) */
export async function getCollectionItems(userId: number, collectionId: number) {
  return query<ItemRow>("SELECT * FROM fn_search_items($1, NULL, $2)", [userId, collectionId]);
}

export type ItemDetail = {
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
  created_at: Date;
  updated_at: Date;
  created_by_name: string | null;
  can_write: boolean;
};

/** Tek kayıt; okuma yetkisi yoksa null (→ notFound) */
export async function getItem(userId: number, itemId: number) {
  if (!Number.isSafeInteger(itemId)) return null;
  return queryOne<ItemDetail>(
    `SELECT i.item_id, i.collection_id, c.name AS collection_name, c.color AS collection_color,
            i.title, i.description, i.status, i.priority, i.due_at, i.completed_at,
            i.created_at, i.updated_at, u.full_name AS created_by_name,
            fn_can_write($2, i.collection_id) AS can_write
     FROM items i
     JOIN collections c ON c.collection_id = i.collection_id
     LEFT JOIN users u ON u.user_id = i.created_by
     WHERE i.item_id = $1
       AND fn_can_read($2, i.collection_id)`,
    [itemId, userId],
  );
}

/** Aşağıdaki sorgular getItem() ile okuma yetkisi doğrulandıktan SONRA çağrılır. */

export async function getItemFieldValues(itemId: number) {
  return query<FieldValue>(
    `SELECT item_id, field_id, value_text, value_number, value_date, value_bool, option_no
     FROM item_field_values WHERE item_id = $1`,
    [itemId],
  );
}

export type ChecklistLine = { line_no: number; content: string; is_done: boolean };

export async function getChecklist(itemId: number) {
  return query<ChecklistLine>(
    "SELECT line_no, content, is_done FROM checklist_items WHERE item_id = $1 ORDER BY line_no",
    [itemId],
  );
}

export type Reminder = { reminder_no: number; remind_at: Date; is_sent: boolean };

export async function getReminders(itemId: number) {
  return query<Reminder>(
    "SELECT reminder_no, remind_at, is_sent FROM reminders WHERE item_id = $1 ORDER BY remind_at",
    [itemId],
  );
}

export type ItemTag = { tag_id: number; name: string; is_mine: boolean; owner_name: string };

/** Kayıttaki etiketler; paylaşılan koleksiyonda başkalarının etiketleri de görünür */
export async function getItemTags(userId: number, itemId: number) {
  return query<ItemTag>(
    `SELECT t.tag_id, t.name, (t.owner_id = $2) AS is_mine, u.full_name AS owner_name
     FROM item_tags it
     JOIN tags t ON t.tag_id = it.tag_id
     JOIN users u ON u.user_id = t.owner_id
     WHERE it.item_id = $1
     ORDER BY (t.owner_id = $2) DESC, t.name`,
    [itemId, userId],
  );
}

export type ActivityRow = {
  log_id: number;
  table_name: string;
  record_id: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  details: Record<string, unknown> | null;
  changed_at: Date;
  user_name: string | null;
};

/** Kaydın geçmişi: kaydın kendisi + alt adımları + özel alan değerleri (trigger'ların yazdığı günlük) */
export async function getItemActivity(itemId: number) {
  return query<ActivityRow>(
    `SELECT l.log_id, l.table_name, l.record_id, l.action, l.details, l.changed_at,
            u.full_name AS user_name
     FROM activity_log l
     LEFT JOIN users u ON u.user_id = l.user_id
     WHERE (l.table_name = 'items' AND l.record_id = $1::text)
        OR (l.table_name IN ('checklist_items', 'item_field_values') AND l.record_id LIKE $2)
     ORDER BY l.changed_at DESC, l.log_id DESC
     LIMIT 20`,
    [itemId, `${itemId}:%`],
  );
}
