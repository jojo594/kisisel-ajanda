"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { call, dbErrorMessage } from "@/lib/db";
import type { ActionState } from "@/lib/types";

/** Pano / arama: kaydı hızlıca tamamla → CALL sp_complete_item (yetkiyi procedure denetler) */
export async function completeItemAction(itemId: number): Promise<ActionState> {
  const user = await requireUser();
  if (!Number.isInteger(itemId) || itemId <= 0) return { error: "Geçersiz kayıt" };
  try {
    await call("CALL sp_complete_item($1, $2)", [user.user_id, itemId]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Pano: hatırlatıcıyı "gördüm" olarak işaretle → CALL sp_mark_reminder_sent */
export async function markReminderSeenAction(itemId: number, reminderNo: number): Promise<ActionState> {
  const user = await requireUser();
  if (!Number.isInteger(itemId) || !Number.isInteger(reminderNo)) return { error: "Geçersiz hatırlatıcı" };
  try {
    await call("CALL sp_mark_reminder_sent($1, $2, $3::smallint)", [user.user_id, itemId, reminderNo]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
