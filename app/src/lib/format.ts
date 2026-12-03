// Tarih / sayı biçimlendirme (Türkçe, Europe/Istanbul)

const TZ = "Europe/Istanbul";

export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(new Date(d));
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  // DATE kolonları "YYYY-MM-DD" string gelir; saat dilimi kaymasın diye öğlen alınır
  const date = typeof d === "string" && d.length === 10 ? new Date(`${d}T12:00:00`) : new Date(d);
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
