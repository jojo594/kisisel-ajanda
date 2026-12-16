import "server-only";
import { Pool, types, type DatabaseError } from "pg";
import { InputError } from "@/lib/format";

/**
 * Tek veritabanı bağlantı havuzu. Uygulamadaki TÜM SQL buradan geçer.
 *
 * Kurallar (proje CLAUDE.md):
 *  - ORM yok; ham, parametreli SQL ($1, $2 …). String birleştirmeyle SQL kurmak yasak.
 *  - Veri değiştiren işlemler stored procedure ile yapılır: call("CALL sp_x($1, $2, NULL)", [...])
 *  - Okumalar fonksiyonlarla (fn_*) veya sahiplik kontrollü SELECT'lerle yapılır.
 */

// Tip dönüşümleri: pg varsayılan olarak BIGINT ve NUMERIC'i string döndürür.
types.setTypeParser(20, (v) => Number(v)); // BIGINT  → number (id'ler küçük)
types.setTypeParser(1700, (v) => parseFloat(v)); // NUMERIC → number
types.setTypeParser(1082, (v) => v); // DATE    → "YYYY-MM-DD" (saat dilimi kayması olmasın)

const globalForPg = globalThis as unknown as { ajandaPool?: Pool };

export const pool =
  globalForPg.ajandaPool ??
  new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

// Geliştirmede hot-reload her seferinde yeni havuz açmasın
if (process.env.NODE_ENV !== "production") globalForPg.ajandaPool = pool;

/** PostgreSQL metinde NUL (\0) kabul etmez; elle bozulmuş URL / cookie hata sayfası açmasın diye atılır */
function clean(params: unknown[]): unknown[] {
  return params.map((p) =>
    typeof p === "string" ? p.replaceAll("\0", "") : Array.isArray(p) ? clean(p) : p,
  );
}

/** SELECT: tüm satırlar */
export async function query<T>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool.query(text, clean(params));
  return res.rows as T[];
}

/** SELECT: tek satır (yoksa null) */
export async function queryOne<T>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/**
 * CALL sp_...: procedure çağrısı. INOUT parametreler (ör. yeni kaydın id'si)
 * tek satır olarak döner: const r = await call<{ p_item_id: number }>(...)
 */
export async function call<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T> {
  const res = await pool.query(text, clean(params));
  return (res.rows[0] ?? {}) as T;
}

/**
 * Birden çok procedure çağrısını tek transaction içinde çalıştırır:
 * hepsi başarılıysa COMMIT, herhangi biri hata verirse ROLLBACK (yarım kayıt kalmaz).
 *   await transaction(async (tx) => { await tx.call("CALL sp_a(...)", [...]); ... });
 */
export async function transaction<R>(
  fn: (tx: { call: <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T> }) => Promise<R>,
): Promise<R> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn({
      call: async <T,>(text: string, params: unknown[] = []) => {
        const res = await client.query(text, clean(params));
        return (res.rows[0] ?? {}) as T;
      },
    });
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Veritabanı hatasını kullanıcıya gösterilecek Türkçe mesaja çevirir.
 * Procedure'lar RAISE EXCEPTION ile zaten Türkçe mesaj üretiyor (P0001 / 42501 / 23514).
 */
export function dbErrorMessage(e: unknown): string {
  if (e instanceof InputError) return e.message;
  const err = e as Partial<DatabaseError>;
  switch (err.code) {
    case "P0001": // RAISE EXCEPTION
    case "42501": // insufficient_privilege (bizim RAISE'lerimiz)
    case "23514": // check_violation (trigger'larımız)
      if (err.message?.startsWith("permission denied")) return "Bu işlem için yetkiniz yok";
      if (err.message?.startsWith("new row for relation")) return "Girilen değer kurallara uymuyor";
      return err.message ?? "Bilinmeyen hata";
    case "23505":
      return "Bu kayıt zaten var";
    case "23503":
      return "İlişkili kayıt bulunamadı";
    case "23502":
      return "Zorunlu bir alan boş bırakıldı";
    case "22001": // string_data_right_truncation (VARCHAR sınırı)
      return "Girilen metin çok uzun";
    case "22P02":
    case "22007":
    case "22008":
      return "Geçersiz değer biçimi";
    default:
      console.error(e);
      return "Beklenmeyen bir hata oluştu";
  }
}
