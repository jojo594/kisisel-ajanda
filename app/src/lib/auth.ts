import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { queryOne } from "@/lib/db";
import type { RoleName } from "@/lib/types";
import { DEFAULT_THEME, THEME_COOKIE, isTheme, type ThemeId } from "@/lib/themes";

export const SESSION_COOKIE = "ajanda_session";

export type CurrentUser = {
  user_id: number;
  email: string;
  full_name: string;
  role_name: RoleName;
  theme: ThemeId;
};

/**
 * Cookie'deki oturum token'ından kullanıcıyı bulur (fn_session_user).
 * Süresi dolmuş / geçersiz token → null. Aynı istekte tek sorgu (React cache).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return queryOne<CurrentUser>(
    "SELECT user_id, email, full_name, role_name, theme FROM fn_session_user($1)",
    [token],
  );
});

/** Geçerli tema: giriş yapılmışsa users.theme, değilse bu tarayıcıda son kullanılan */
export async function getTheme(): Promise<ThemeId> {
  const user = await getCurrentUser();
  const value = user?.theme ?? (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(value) ? value : DEFAULT_THEME;
}

/** Giriş zorunlu sayfalar / action'lar için */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/giris");
  return user;
}

/** Sadece admin */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role_name !== "admin") redirect("/");
  return user;
}
