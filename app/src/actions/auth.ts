"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { call, dbErrorMessage, queryOne } from "@/lib/db";
import { getTheme, SESSION_COOKIE } from "@/lib/auth";
import { THEME_COOKIE, THEME_COOKIE_OPTIONS } from "@/lib/themes";
import type { ActionState } from "@/lib/types";

type LoginRow = { token: string; expires_at: Date };

async function startSession(email: string, password: string): Promise<boolean> {
  // Şifre veritabanında doğrulanır (pgcrypto crypt). Yanlışsa 0 satır.
  const row = await queryOne<LoginRow>(
    "SELECT token, expires_at FROM fn_login($1, $2)",
    [email, password],
  );
  if (!row) return false;

  (await cookies()).set(SESSION_COOKIE, row.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(row.expires_at),
  });
  return true;
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "E-posta ve şifre gerekli" };

  try {
    if (!(await startSession(email, password))) {
      return { error: "E-posta veya şifre hatalı" };
    }
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  redirect("/");
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const fullName = String(formData.get("full_name") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const password2 = String(formData.get("password2") ?? "");
  if (password !== password2) return { error: "Şifreler eşleşmiyor" };

  try {
    // sp_register_user: bcrypt hash + varsayılan rol 'editor'
    await call("CALL sp_register_user($1, $2, $3, NULL)", [email, password, fullName]);
    await startSession(email, password);
  } catch (e) {
    return { error: dbErrorMessage(e) };
  }
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  // Giriş ekranı, çıkış yapan kullanıcının temasıyla açılsın
  store.set(THEME_COOKIE, await getTheme(), THEME_COOKIE_OPTIONS);
  if (token) await call("CALL sp_logout($1)", [token]);
  store.delete(SESSION_COOKIE);
  redirect("/giris");
}
