"use server";

import { revalidatePath } from "next/cache";
import { call, dbErrorMessage } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { ActionState } from "@/lib/types";

function parseId(v: unknown): number | null {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** Etiketi yeniden adlandır → sp_rename_tag (sahiplik procedure içinde kontrol edilir) */
export async function renameTagAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const tagId = parseId(formData.get("tag_id"));
  const name = String(formData.get("name") ?? "").trim();
  if (!tagId) return { error: "Geçersiz etiket" };
  if (!name.replace(/^#+/, "").trim()) return { error: "Etiket adı boş olamaz" };
  if (name.includes(",")) return { error: "Etiket adında virgül olamaz" };
  if (name.length > 50) return { error: "Etiket adı en fazla 50 karakter olabilir" };

  try {
    await call("CALL sp_rename_tag($1, $2, $3)", [user.user_id, tagId, name]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Etiketi sil → sp_delete_tag (item_tags satırları CASCADE ile gider, kayıtlar kalır) */
export async function deleteTagAction(tagId: number): Promise<ActionState> {
  const user = await requireUser();
  const id = parseId(tagId);
  if (!id) return { error: "Geçersiz etiket" };

  try {
    await call("CALL sp_delete_tag($1, $2)", [user.user_id, id]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
