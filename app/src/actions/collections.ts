"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { call, dbErrorMessage, query, transaction } from "@/lib/db";
import type { ActionState } from "@/lib/types";

/**
 * Koleksiyon ve özel alan işlemleri.
 * Tüm yazmalar stored procedure ile yapılır; yetki kontrolü procedure içinde
 * (fn_is_collection_owner / viewer kontrolü) — buradaki kontroller sadece kullanıcı dostu mesaj içindir.
 */

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function refresh() {
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------
// KOLEKSİYON
// ---------------------------------------------------------------------

export async function createCollectionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const name = str(fd, "name");
  if (!name) return { error: "Koleksiyon adı gerekli" };

  let newId: number;
  try {
    const row = await call<{ p_collection_id: number }>(
      "CALL sp_create_collection($1, $2, $3, $4, NULL)",
      [user.user_id, name, str(fd, "description"), str(fd, "color")],
    );
    newId = row.p_collection_id;
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  redirect(`/koleksiyon/${newId}`);
}

export async function updateCollectionAction(
  collectionId: number,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const name = str(fd, "name");
  if (!name) return { error: "Koleksiyon adı gerekli" };
  try {
    await call("CALL sp_update_collection($1, $2, $3, $4, $5)", [
      user.user_id,
      collectionId,
      name,
      str(fd, "description"),
      str(fd, "color"),
    ]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function deleteCollectionAction(collectionId: number): Promise<ActionState> {
  const user = await requireUser();
  try {
    await call("CALL sp_delete_collection($1, $2)", [user.user_id, collectionId]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  redirect("/");
}

// ---------------------------------------------------------------------
// ÖZEL ALANLAR
// ---------------------------------------------------------------------

export async function addFieldAction(
  collectionId: number,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const name = str(fd, "name");
  const type = str(fd, "field_type");
  if (!name) return { error: "Alan adı gerekli" };

  const options =
    type === "select"
      ? str(fd, "options")
          .split(/\r?\n|,/)
          .map((o) => o.trim())
          .filter(Boolean)
      : null;

  try {
    await call("CALL sp_add_field($1, $2, $3, $4, $5, $6, NULL)", [
      user.user_id,
      collectionId,
      name,
      type,
      fd.get("is_required") === "on",
      options,
    ]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function updateFieldAction(
  fieldId: number,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const name = str(fd, "name");
  if (!name) return { error: "Alan adı gerekli" };
  try {
    // position NULL → procedure mevcut sırayı korur
    await call("CALL sp_update_field($1, $2, $3, $4, NULL)", [
      user.user_id,
      fieldId,
      name,
      fd.get("is_required") === "on",
    ]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function setFieldRequiredAction(
  fieldId: number,
  name: string,
  isRequired: boolean,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await call("CALL sp_update_field($1, $2, $3, $4, NULL)", [user.user_id, fieldId, name, isRequired]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

/**
 * Alanı bir yukarı / aşağı taşır: sıra yeniden numaralandırılır (0, 1, 2 …)
 * ve değişen her alan için sp_update_field çağrılır.
 */
export async function moveFieldAction(fieldId: number, direction: "up" | "down"): Promise<ActionState> {
  const user = await requireUser();
  try {
    // Sadece sahibin görebileceği alan listesi (sahip değilse boş döner)
    const fields = await query<{ field_id: number; name: string; position: number }>(
      `SELECT f.field_id, f.name, f.position
       FROM field_definitions f
       WHERE f.collection_id = (SELECT collection_id FROM field_definitions WHERE field_id = $1)
         AND fn_is_collection_owner($2, f.collection_id)
       ORDER BY f.position, f.field_id`,
      [fieldId, user.user_id],
    );
    const idx = fields.findIndex((f) => f.field_id === fieldId);
    if (idx === -1) return { error: "Alanları sadece koleksiyon sahibi düzenleyebilir" };
    const target = direction === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= fields.length) return { ok: true };

    const ordered = [...fields];
    [ordered[idx], ordered[target]] = [ordered[target], ordered[idx]];
    await transaction(async (tx) => {
      for (let i = 0; i < ordered.length; i++) {
        const f = ordered[i];
        if (f.position !== i) {
          await tx.call("CALL sp_update_field($1, $2, $3, NULL, $4)", [user.user_id, f.field_id, f.name, i]);
        }
      }
    });
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function addSelectOptionAction(
  fieldId: number,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const label = str(fd, "label");
  if (!label) return { error: "Seçenek adı gerekli" };
  try {
    await call("CALL sp_add_select_option($1, $2, $3, NULL)", [user.user_id, fieldId, label]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}

export async function deleteFieldAction(fieldId: number): Promise<ActionState> {
  const user = await requireUser();
  try {
    await call("CALL sp_delete_field($1, $2)", [user.user_id, fieldId]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  refresh();
  return { ok: true };
}
