"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { call, dbErrorMessage, query, queryOne, transaction } from "@/lib/db";
import { assertYear, fromDateTimeLocal } from "@/lib/format";
import { PRIORITY_LABELS, STATUS_LABELS, type ActionState, type FieldType } from "@/lib/types";

/**
 * Kayıt (item) işlemleri. Tüm yazmalar stored procedure ile;
 * yetki (fn_assert_can_write) procedure'ların içinde kontrol edilir.
 */

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function refresh() {
  revalidatePath("/", "layout");
}

const isStatus = (s: string) => s in STATUS_LABELS;
const isPriority = (s: string) => s in PRIORITY_LABELS;

/** "a, b ,#c" → ["a","b","c"] (temizliği procedure da yapar) */
function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/** VARCHAR sınırları (01_ddl_tables.sql); hangi satırın uzun olduğunu söylemek için burada da bakılır */
function tooLong(values: string[], max: number, label: string): string | null {
  const bad = values.find((v) => v.length > max);
  return bad ? `${label} en fazla ${max} karakter olabilir: “${bad.slice(0, 30)}…”` : null;
}

type FieldMeta = { field_id: number; name: string; field_type: FieldType; is_required: boolean };

/** Kaydın / koleksiyonun alan tanımları (okuma yetkisi kontrollü) */
async function fieldsOfCollection(userId: number, collectionId: number) {
  return query<FieldMeta>(
    `SELECT field_id, name, field_type, is_required
     FROM field_definitions
     WHERE collection_id = $1 AND fn_can_read($2, collection_id)
     ORDER BY position, field_id`,
    [collectionId, userId],
  );
}

/** Formdaki field_<id> değerini procedure'ün beklediği metne çevirir ('' = boş) */
function fieldValueFromForm(fd: FormData, f: FieldMeta): string {
  const key = `field_${f.field_id}`;
  if (f.field_type === "checkbox") return fd.get(key) === "on" ? "true" : "false";
  const value = str(fd, key);
  if (f.field_type === "date" && value) assertYear(value);
  return value;
}

function missingRequired(fd: FormData, fields: FieldMeta[]): string | null {
  const missing = fields.filter(
    (f) => f.is_required && f.field_type !== "checkbox" && !fieldValueFromForm(fd, f),
  );
  return missing.length ? `Zorunlu alan boş: ${missing.map((f) => f.name).join(", ")}` : null;
}

// ---------------------------------------------------------------------
// KAYIT OLUŞTUR / GÜNCELLE / SİL
// ---------------------------------------------------------------------

export async function createItemAction(
  collectionId: number,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const title = str(fd, "title");
  if (!title) return { error: "Başlık gerekli" };
  const priority = str(fd, "priority") || "medium";
  if (!isPriority(priority)) return { error: "Geçersiz öncelik" };

  const fields = await fieldsOfCollection(user.user_id, collectionId);
  const missing = missingRequired(fd, fields);
  if (missing) return { error: missing };

  const checklist = str(fd, "checklist")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const tags = parseTags(str(fd, "tags"));
  const long = tooLong(tags, 50, "Etiket") ?? tooLong(checklist, 300, "Alt adım");
  if (long) return { error: long };

  try {
    // Kayıt + özel alan değerleri tek transaction: bir değer hatalıysa hiçbiri kalmaz
    await transaction(async (tx) => {
      const row = await tx.call<{ p_item_id: number }>(
        "CALL sp_create_item($1, $2, $3, $4, $5, $6, $7, $8, NULL)",
        [
          user.user_id,
          collectionId,
          title,
          str(fd, "description"),
          priority,
          fromDateTimeLocal(fd.get("due_at")),
          tags,
          checklist,
        ],
      );
      for (const f of fields) {
        const value = fieldValueFromForm(fd, f);
        if (!value) continue;
        await tx.call("CALL sp_set_field_value($1, $2, $3, $4)", [user.user_id, row.p_item_id, f.field_id, value]);
      }
    });
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function updateItemAction(itemId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const title = str(fd, "title");
  const status = str(fd, "status");
  const priority = str(fd, "priority");
  if (!title) return { error: "Başlık gerekli" };
  if (!isStatus(status) || !isPriority(priority)) return { error: "Geçersiz durum veya öncelik" };

  try {
    await call("CALL sp_update_item($1, $2, $3, $4, $5, $6, $7)", [
      user.user_id,
      itemId,
      title,
      str(fd, "description"),
      status,
      priority,
      fromDateTimeLocal(fd.get("due_at")),
    ]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

/** Panodaki hızlı durum değişikliği: diğer alanlar mevcut değerleriyle aynen gönderilir */
export async function setItemStatusAction(itemId: number, status: string): Promise<ActionState> {
  const user = await requireUser();
  if (!isStatus(status)) return { error: "Geçersiz durum" };
  try {
    const item = await queryOne<{ title: string; description: string | null; priority: string; due_at: Date | null }>(
      `SELECT title, description, priority, due_at FROM items
       WHERE item_id = $1 AND fn_can_read($2, collection_id)`,
      [itemId, user.user_id],
    );
    if (!item) return { error: "Kayıt bulunamadı" };
    await call("CALL sp_update_item($1, $2, $3, $4, $5, $6, $7)", [
      user.user_id,
      itemId,
      item.title,
      item.description ?? "",
      status,
      item.priority,
      item.due_at,
    ]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function completeItemAction(itemId: number): Promise<ActionState> {
  const user = await requireUser();
  try {
    await call("CALL sp_complete_item($1, $2)", [user.user_id, itemId]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function deleteItemAction(itemId: number, collectionId: number): Promise<ActionState> {
  const user = await requireUser();
  try {
    await call("CALL sp_delete_item($1, $2)", [user.user_id, itemId]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  redirect(`/koleksiyon/${collectionId}`);
}

// ---------------------------------------------------------------------
// ÖZEL ALAN DEĞERLERİ
// ---------------------------------------------------------------------

export async function setFieldValuesAction(itemId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  try {
    const item = await queryOne<{ collection_id: number }>(
      "SELECT collection_id FROM items WHERE item_id = $1 AND fn_can_read($2, collection_id)",
      [itemId, user.user_id],
    );
    if (!item) return { error: "Kayıt bulunamadı" };
    const fields = await fieldsOfCollection(user.user_id, item.collection_id);
    const missing = missingRequired(fd, fields);
    if (missing) return { error: missing };

    // Boş değer = procedure satırı siler (alanı temizler)
    // Tek transaction: bir alan hatalıysa hiçbiri kaydedilmez
    await transaction(async (tx) => {
      for (const f of fields) {
        await tx.call("CALL sp_set_field_value($1, $2, $3, $4)", [
          user.user_id,
          itemId,
          f.field_id,
          fieldValueFromForm(fd, f),
        ]);
      }
    });
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------------
// ETİKETLER
// ---------------------------------------------------------------------

export async function setItemTagsAction(itemId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const tags = parseTags(str(fd, "tags"));
  const long = tooLong(tags, 50, "Etiket");
  if (long) return { error: long };
  try {
    await call("CALL sp_set_item_tags($1, $2, $3)", [user.user_id, itemId, tags]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------------
// ALT ADIMLAR (checklist)
// ---------------------------------------------------------------------

export async function addChecklistLineAction(itemId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const content = str(fd, "content");
  if (!content) return { error: "Alt adım metni gerekli" };
  try {
    await call("CALL sp_add_checklist_line($1, $2, $3, NULL)", [user.user_id, itemId, content]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

/** İşaretleme; trigger tüm adımlar bitince kaydı 'done', işaret kalkınca 'in_progress' yapar */
export async function setChecklistLineAction(itemId: number, lineNo: number, isDone: boolean): Promise<ActionState> {
  const user = await requireUser();
  try {
    await call("CALL sp_set_checklist_line($1, $2, $3, $4)", [user.user_id, itemId, lineNo, isDone]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function deleteChecklistLineAction(itemId: number, lineNo: number): Promise<ActionState> {
  const user = await requireUser();
  try {
    await call("CALL sp_delete_checklist_line($1, $2, $3)", [user.user_id, itemId, lineNo]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------------
// HATIRLATICILAR
// ---------------------------------------------------------------------

export async function addReminderAction(itemId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  try {
    const remindAt = fromDateTimeLocal(fd.get("remind_at"));
    if (!remindAt) return { error: "Hatırlatma zamanı gerekli" };
    await call("CALL sp_add_reminder($1, $2, $3, NULL)", [user.user_id, itemId, remindAt]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function deleteReminderAction(itemId: number, reminderNo: number): Promise<ActionState> {
  const user = await requireUser();
  try {
    await call("CALL sp_delete_reminder($1, $2, $3)", [user.user_id, itemId, reminderNo]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}
