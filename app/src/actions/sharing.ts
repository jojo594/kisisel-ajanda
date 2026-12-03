"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { call, dbErrorMessage } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { ActionState, SharePermission } from "@/lib/types";

function parseId(v: unknown): number | null {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function parsePermission(v: unknown): SharePermission | null {
  return v === "read" || v === "write" ? v : null;
}

/**
 * E-postayla paylaş → sp_share_collection.
 * Sadece sahip paylaşabilir (procedure kontrol eder). Aynı kişiyle tekrar
 * paylaşılırsa ON CONFLICT ile izin güncellenir.
 */
export async function shareCollectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const collectionId = parseId(formData.get("collection_id"));
  const email = String(formData.get("email") ?? "").trim();
  const permission = parsePermission(formData.get("permission"));
  if (!collectionId) return { error: "Geçersiz koleksiyon" };
  if (!email) return { error: "E-posta adresi girin" };
  if (!permission) return { error: "İzin seçin" };
  if (email.toLowerCase() === user.email.toLowerCase()) {
    return { error: "Koleksiyonu kendinizle paylaşamazsınız" };
  }

  try {
    await call("CALL sp_share_collection($1, $2, $3, $4)", [user.user_id, collectionId, email, permission]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Mevcut paylaşımın iznini değiştir (aynı procedure, upsert) */
export async function changeSharePermissionAction(
  collectionId: number,
  email: string,
  permission: string,
): Promise<ActionState> {
  const user = await requireUser();
  const cid = parseId(collectionId);
  const perm = parsePermission(permission);
  if (!cid || !perm || !email) return { error: "Geçersiz istek" };

  try {
    await call("CALL sp_share_collection($1, $2, $3, $4)", [user.user_id, cid, email, perm]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Sahip bir kişiyi paylaşımdan çıkarır → sp_unshare_collection */
export async function unshareAction(collectionId: number, targetUserId: number): Promise<ActionState> {
  const user = await requireUser();
  const cid = parseId(collectionId);
  const target = parseId(targetUserId);
  if (!cid || !target) return { error: "Geçersiz istek" };

  try {
    await call("CALL sp_unshare_collection($1, $2, $3)", [user.user_id, cid, target]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Paylaşılan kişi kendini çıkarır → sp_unshare_collection(ben, koleksiyon, ben) */
export async function leaveShareAction(collectionId: number): Promise<ActionState> {
  const user = await requireUser();
  const cid = parseId(collectionId);
  if (!cid) return { error: "Geçersiz istek" };

  try {
    await call("CALL sp_unshare_collection($1, $2, $3)", [user.user_id, cid, user.user_id]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  redirect("/");
}
