"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { call, dbErrorMessage } from "@/lib/db";
import { requireUser, SESSION_COOKIE } from "@/lib/auth";
import { isTheme, THEME_COOKIE, THEME_COOKIE_OPTIONS } from "@/lib/themes";
import type { ActionState } from "@/lib/types";

/** Ad soyad + e-posta güncelle → sp_update_profile */
export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  if (!fullName || !email) return { error: "Ad soyad ve e-posta boş bırakılamaz" };

  try {
    await call("CALL sp_update_profile($1, $2, $3)", [user.user_id, fullName, email]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Tema seç → sp_set_theme (users.theme) */
export async function setThemeAction(theme: string): Promise<ActionState> {
  const user = await requireUser();
  if (!isTheme(theme)) return { error: "Geçersiz tema" };

  try {
    await call("CALL sp_set_theme($1, $2)", [user.user_id, theme]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  (await cookies()).set(THEME_COOKIE, theme, THEME_COOKIE_OPTIONS);
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Şifre değiştir → sp_change_password.
 * Eski şifre veritabanında pgcrypto crypt() ile doğrulanır; başarılı olursa
 * procedure kullanıcının TÜM oturumlarını siler. Bu yüzden cookie de silinir
 * ve kullanıcı yeni şifresiyle tekrar giriş yapar.
 */
export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const current = String(formData.get("current_password") ?? "");
  const next = String(formData.get("new_password") ?? "");
  const next2 = String(formData.get("new_password2") ?? "");

  if (!current || !next) return { error: "Tüm alanları doldurun" };
  if (next !== next2) return { error: "Yeni şifreler eşleşmiyor" };
  if (next === current) return { error: "Yeni şifre mevcut şifreyle aynı olamaz" };

  try {
    await call("CALL sp_change_password($1, $2, $3)", [user.user_id, current, next]);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/giris?sifre=degisti");
}
