"use server";

import { revalidatePath } from "next/cache";
import { call, dbErrorMessage } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import type { ActionState, RoleName } from "@/lib/types";

const ROLES: RoleName[] = ["admin", "editor", "viewer"];

function parseId(v: unknown): number | null {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** Kullanıcının rolünü değiştir → sp_set_user_role (admin kontrolü procedure içinde de var) */
export async function setUserRoleAction(targetUserId: number, role: string): Promise<ActionState> {
  const admin = await requireAdmin();
  const target = parseId(targetUserId);
  if (!target || !ROLES.includes(role as RoleName)) return { error: "Geçersiz istek" };
  if (target === admin.user_id) return { error: "Kendi rolünüzü değiştiremezsiniz" };

  try {
    await call("CALL sp_set_user_role($1, $2, $3)", [admin.user_id, target, role]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Kullanıcıyı sil → sp_delete_user.
 * Koleksiyonları, etiketleri, oturumları ve paylaşımları CASCADE ile silinir;
 * başkalarının koleksiyonlarına eklediği kayıtlar kalır (created_by → NULL).
 */
export async function deleteUserAction(targetUserId: number): Promise<ActionState> {
  const admin = await requireAdmin();
  const target = parseId(targetUserId);
  if (!target) return { error: "Geçersiz istek" };
  if (target === admin.user_id) return { error: "Kendi hesabınızı buradan silemezsiniz" };

  try {
    await call("CALL sp_delete_user($1, $2)", [admin.user_id, target]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
