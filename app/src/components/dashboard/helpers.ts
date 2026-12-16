// Pano, arama ve takvim ekranlarının ortak yardımcıları (tarih anahtarları, yetki)
import type { CurrentUser } from "@/lib/auth";
import type { CollectionSummary } from "@/lib/types";
import { MAX_YEAR, MIN_YEAR } from "@/lib/format";

export const TZ = "Europe/Istanbul";

/** Bir anın İstanbul saatine göre gün anahtarı: "YYYY-MM-DD" */
export function istanbulDayKey(d: Date | string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TZ,
  }).format(new Date(d));
}

/** "YYYY-MM-DD" (İstanbul günü) → o günün başlangıcı, TIMESTAMPTZ metni (Türkiye 2016'dan beri sabit +03:00) */
export function dayStartIso(dayKey: string): string {
  return `${dayKey}T00:00:00+03:00`;
}

/** "YYYY-MM-DD" + n gün → "YYYY-MM-DD" (takvim aritmetiği UTC üzerinden, saat dilimi kaymaz) */
export function addDays(dayKey: string, n: number): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** İki gün anahtarı arasındaki gün farkı (b - a) */
export function dayDiff(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

export function isValidDayKey(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (y < MIN_YEAR || y >= MAX_YEAR) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function timeOf(d: Date | string): string {
  return new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(d));
}

function shortDate(d: Date | string): string {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: TZ }).format(new Date(d));
}

/** Bitiş tarihini göreli yazar: "Bugün 17:48", "Yarın 09:00", "3 gün gecikti", "5 gün sonra · 8 Ara" */
export function relativeDue(due: Date | string, now = new Date()): string {
  const diff = dayDiff(istanbulDayKey(now), istanbulDayKey(due));
  if (diff === 0) return `Bugün ${timeOf(due)}`;
  if (diff === 1) return `Yarın ${timeOf(due)}`;
  if (diff === -1) return `Dün ${timeOf(due)}`;
  if (diff < 0) return `${-diff} gün önce · ${shortDate(due)}`;
  return `${diff} gün sonra · ${shortDate(due)}`;
}

/**
 * Kullanıcının yazabildiği koleksiyonlar (fn_can_write ile aynı kural):
 * viewer rolü hiçbir yere yazamaz; diğerleri sahibi oldukları veya 'write' izinli paylaşımlara yazar.
 * Sadece butonları gizlemek için; asıl kontrolü procedure yapar.
 */
export function writableCollectionIds(user: CurrentUser, collections: CollectionSummary[]): Set<number> {
  if (user.role_name === "viewer") return new Set();
  return new Set(
    collections.filter((c) => c.my_permission === "owner" || c.my_permission === "write").map((c) => c.collection_id),
  );
}

export const TODAY_LONG = () =>
  new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(
    new Date(),
  );
