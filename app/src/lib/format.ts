// Tarih / sayı biçimlendirme (Türkçe, Europe/Istanbul)

const TZ = "Europe/Istanbul";

/** Kabul edilen tarih aralığı; <input min/max> ve sunucu kontrolü ortak kullanır */
export const MIN_YEAR = 1900;
export const MAX_YEAR = 2200;
export const DATE_LIMITS = { min: "1900-01-01", max: "2199-12-31" };
export const DATETIME_LIMITS = { min: "1900-01-01T00:00", max: "2199-12-31T23:59" };

/** Kullanıcıya aynen gösterilecek girdi hatası (dbErrorMessage tanır) */
export class InputError extends Error {}

/** "YYYY-…" ile başlayan form değerinin yılını denetler (tarayıcı 20262 gibi yıllara izin veriyor) */
export function assertYear(value: string): void {
  const year = Number(/^(\d+)-/.exec(value)?.[1]);
  if (!(year >= MIN_YEAR && year < MAX_YEAR)) throw new InputError("Geçersiz tarih: yılı kontrol et");
}

function isValidDate(d: Date): boolean {
  return !Number.isNaN(d.getTime());
}

export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  if (!isValidDate(date)) return String(d);
  // Yıl sadece bu yıldan farklıysa yazılır
  const yearOf = (x: Date) => new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: TZ }).format(x);
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: yearOf(date) === yearOf(new Date()) ? undefined : "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(date);
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  // DATE kolonları "YYYY-MM-DD" string gelir; saat dilimi kaymasın diye öğlen alınır
  const date = typeof d === "string" && d.length === 10 ? new Date(`${d}T12:00:00`) : new Date(d);
  if (!isValidDate(date)) return String(d);
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(date);
}

/** <input type="datetime-local"> için "YYYY-MM-DDTHH:mm" (İstanbul saati) */
export function toDateTimeLocal(d: Date | string | null | undefined): string {
  if (!d) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(new Date(d));
  return parts.replace(" ", "T");
}

/** datetime-local değerini (İstanbul saati) TIMESTAMPTZ için ISO metne çevirir; boşsa null */
export function fromDateTimeLocal(v: FormDataEntryValue | null): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  assertYear(s);
  return `${s}:00+03:00`;
}

export function isOverdue(due: Date | string | null, status: string): boolean {
  if (!due) return false;
  return (status === "todo" || status === "in_progress") && new Date(due) < new Date();
}

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return "";
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(n);
}
