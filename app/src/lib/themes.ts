// Seçilebilir arayüz temaları. ck_users_theme kısıtı (01_ddl_tables.sql) ve
// app/themes.css blokları ile aynı olmalı.

export const THEMES = [
  { id: "ocean", label: "Okyanus", description: "Lacivert, parlak mavi ve denizanaları", scheme: "dark" },
  { id: "coffee", label: "Kahve", description: "Sıcak kahverengi, bakır ve su yeşili", scheme: "dark" },
  { id: "nature", label: "Doğa", description: "Gün batımı, yeşil tepeler", scheme: "dark" },
  { id: "cyber", label: "Siber Mavi", description: "Camgöbeği çizgiler, kesik köşeler", scheme: "dark" },
  { id: "crimson", label: "Kızıl Ağ", description: "Kırmızı kontrol paneli", scheme: "dark" },
  { id: "cosmic", label: "Kozmik", description: "Siyah, kırık beyaz, tek kırmızı", scheme: "dark" },
  { id: "clinic", label: "Teşhis", description: "Gece mavisi ve EKG çizgisi", scheme: "dark" },
  { id: "tactile", label: "Neo", description: "Kabarık yüzeyler, camgöbeği parıltı", scheme: "dark" },
  { id: "moon", label: "Ay Çölü", description: "Alacakaranlık, kum ve pembe ay", scheme: "dark" },
  { id: "fuji", label: "Fuji", description: "Minimalist sakura, krem pembe (açık)", scheme: "light" },
  { id: "sakura", label: "Sakura Köprüsü", description: "Suluboya pembe ve lavanta (açık)", scheme: "light" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const DEFAULT_THEME: ThemeId = "ocean";

/** Bu tarayıcıda son kullanılan tema: giriş ekranında (kullanıcı henüz belli değilken) kullanılır */
export const THEME_COOKIE = "ajanda_theme";
export const THEME_COOKIE_OPTIONS = { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 } as const;

export function isTheme(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

/** Açık mı koyu mu: <html class="dark"> ve bildirim (toast) renkleri için */
export function themeScheme(id: ThemeId): "light" | "dark" {
  return THEMES.find((t) => t.id === id)?.scheme ?? "dark";
}
