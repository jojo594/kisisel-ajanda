import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Database, Eye, Info, Lock, Pencil, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { PERMISSION_LABELS, ROLE_LABELS, type RoleName } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminTabs, type AdminTab } from "@/components/admin/admin-tabs";
import { DeleteUserButton, RoleSelect } from "@/components/admin/user-actions";
import { LogFilters } from "@/components/admin/log-filters";
import { ACTION_CLASS, ACTION_LABELS, ActivityDetails, TABLE_LABELS } from "@/components/admin/activity-format";
import { ROLE_DESCRIPTIONS } from "@/components/profile/role-info";

export const metadata: Metadata = { title: "Yönetim · Kişisel Ajanda" };

const PAGE_SIZE = 50;
const TABS: AdminTab[] = ["kullanicilar", "gunluk", "roller"];

type AdminUserRow = {
  user_id: number;
  email: string;
  full_name: string;
  role_name: RoleName;
  created_at: Date;
  collection_count: number;
  item_count: number;
  last_login: Date | null;
};

type LogRow = {
  log_id: number;
  user_id: number | null;
  full_name: string | null;
  table_name: string;
  record_id: string;
  action: string;
  details: Record<string, unknown> | null;
  changed_columns: string[];
  changed_at: Date;
  total: number;
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() ? s.trim() : null;
}

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireAdmin();
  const sp = await searchParams;

  const sekme = first(sp.sekme);
  const tab: AdminTab = TABS.includes(sekme as AdminTab) ? (sekme as AdminTab) : "kullanicilar";

  // Filtreler: sadece bilinen değerler kabul edilir, hepsi parametre olarak gider
  const tabloRaw = first(sp.tablo);
  const tablo = tabloRaw && tabloRaw in TABLE_LABELS ? tabloRaw : null;
  const islemRaw = first(sp.islem);
  const islem = islemRaw && islemRaw in ACTION_LABELS ? islemRaw : null;
  const kullaniciRaw = first(sp.kullanici);
  const kullanici = kullaniciRaw && /^\d{1,15}$/.test(kullaniciRaw) ? kullaniciRaw : null;
  const sayfaRaw = Number(first(sp.sayfa) ?? "1");
  const sayfa = Number.isSafeInteger(sayfaRaw) && sayfaRaw > 0 ? sayfaRaw : 1;

  const [users, logRows, roleCounts] = await Promise.all([
    // fn_admin_user_list kendi içinde de admin kontrolü yapar
    query<AdminUserRow>("SELECT * FROM fn_admin_user_list($1)", [admin.user_id]),
    query<LogRow>(
      `SELECT l.log_id, l.user_id, u.full_name, l.table_name, l.record_id, l.action,
              -- Gizlilik: hesap işlemleri (users) dışında içerik gösterilmez, sadece hangi kolonların
              -- değiştiği. Adminin kendi satırları da gizli: kullanıcı silince CASCADE ile giden
              -- kayıtlar admin adına günlüğe düşer.
              CASE WHEN l.table_name = 'users' THEN l.details END AS details,
              CASE WHEN l.action = 'UPDATE' THEN ARRAY(SELECT jsonb_object_keys(l.details)) ELSE '{}' END AS changed_columns,
              l.changed_at, count(*) OVER () AS total
       FROM activity_log l
       LEFT JOIN users u ON u.user_id = l.user_id
       WHERE ($1::text   IS NULL OR l.table_name = $1)
         AND ($2::text   IS NULL OR l.action     = $2)
         AND ($3::bigint IS NULL OR l.user_id    = $3)
       ORDER BY l.changed_at DESC, l.log_id DESC
       LIMIT $4 OFFSET $5`,
      [tablo, islem, kullanici, PAGE_SIZE, (sayfa - 1) * PAGE_SIZE],
    ),
    query<{ name: RoleName; user_count: number }>(
      `SELECT r.name, count(u.user_id) AS user_count
       FROM roles r
       LEFT JOIN users u USING (role_id)
       GROUP BY r.role_id, r.name
       ORDER BY r.role_id`,
    ),
  ]);

  const total = logRows[0]?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageHref(p: number) {
    const params = new URLSearchParams({ sekme: "gunluk" });
    if (tablo) params.set("tablo", tablo);
    if (islem) params.set("islem", islem);
    if (kullanici) params.set("kullanici", kullanici);
    if (p > 1) params.set("sayfa", String(p));
    return `/admin?${params.toString()}`;
  }

  const usersTab = (
    <Card>
      <CardHeader>
        <CardTitle>Kullanıcılar</CardTitle>
        <CardDescription>
          {users.length} kayıtlı kullanıcı. Rol değişikliği hemen geçerli olur. Yönetici, kullanıcıların ajanda
          içeriğini göremez; sadece sayıları görür.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Kullanıcı</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Kayıt tarihi</TableHead>
              <TableHead className="text-right">Koleksiyon</TableHead>
              <TableHead className="text-right">Kayıt</TableHead>
              <TableHead>Son giriş</TableHead>
              <TableHead className="pr-4 text-right">
                <span className="sr-only">İşlemler</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const self = u.user_id === admin.user_id;
              return (
                <TableRow key={u.user_id}>
                  <TableCell className="pl-4">
                    <div className="max-w-56 truncate font-medium" title={u.full_name}>
                      {u.full_name}
                      {self && (
                        <Badge variant="outline" className="ml-2">
                          Siz
                        </Badge>
                      )}
                    </div>
                    <div className="max-w-56 truncate text-xs text-muted-foreground" title={u.email}>
                      {u.email}
                    </div>
                  </TableCell>
                  <TableCell>
                    <RoleSelect userId={u.user_id} name={u.full_name} role={u.role_name} disabled={self} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(u.created_at)}</TableCell>
                  <TableCell className="text-right tabular-nums">{u.collection_count}</TableCell>
                  <TableCell className="text-right tabular-nums">{u.item_count}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {u.last_login ? formatDateTime(u.last_login) : "—"}
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <DeleteUserButton
                      userId={u.user_id}
                      name={u.full_name}
                      email={u.email}
                      collectionCount={u.collection_count}
                      disabled={self}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <p className="px-4 pt-3 text-xs text-muted-foreground">
          Kullanıcı silindiğinde koleksiyonları (ve içindeki kayıtlar), etiketleri, paylaşımları ve oturumları silinir.
          Başkalarının paylaşılan koleksiyonlarına eklediği kayıtlar kalır, “oluşturan” alanı boşalır (created_by →
          NULL). Kendi rolünüzü değiştiremez, kendinizi silemezsiniz — sistemde her zaman bir yönetici kalır.
        </p>
      </CardContent>
    </Card>
  );

  const logTab = (
    <Card>
      <CardHeader>
        <CardTitle>Aktivite günlüğü</CardTitle>
        <CardDescription>
          {total} kayıt · sayfa {Math.min(sayfa, pageCount)} / {pageCount}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-0">
        <div className="space-y-3 px-4">
          <Alert>
            <Lock />
            <AlertDescription>
              Bu günlüğe yalnızca veritabanı trigger&apos;ları (<code>tf_activity_log</code>, SECURITY DEFINER) yazar.
              Uygulamanın bağlandığı <code>ajanda_app</code> rolünün bu tabloda sadece SELECT yetkisi vardır: kayıt
              ekleyemez, değiştiremez, silemez. Şifre hash&apos;leri günlüğe yazılmaz. Kullanıcıların ajanda içeriği
              burada gösterilmez; sadece kimin, ne zaman, hangi tabloda işlem yaptığı görünür.
            </AlertDescription>
          </Alert>
          <LogFilters
            tablo={tablo}
            islem={islem}
            kullanici={kullanici}
            users={users.map((u) => ({ user_id: u.user_id, full_name: u.full_name }))}
          />
        </div>
        {logRows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Bu filtrelere uyan kayıt yok.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Zaman</TableHead>
                <TableHead>Kullanıcı</TableHead>
                <TableHead>İşlem</TableHead>
                <TableHead>Tablo</TableHead>
                <TableHead>Kayıt</TableHead>
                <TableHead className="pr-4">Ayrıntılar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logRows.map((l) => (
                <TableRow key={l.log_id} className="align-top">
                  <TableCell className="pl-4 text-muted-foreground tabular-nums">{formatDateTime(l.changed_at)}</TableCell>
                  <TableCell className="max-w-40 truncate">
                    {l.full_name ?? <span className="text-muted-foreground italic">sistem / silinmiş</span>}
                  </TableCell>
                  <TableCell>
                    <Badge className={ACTION_CLASS[l.action]}>{ACTION_LABELS[l.action] ?? l.action}</Badge>
                  </TableCell>
                  <TableCell>
                    <div>{TABLE_LABELS[l.table_name] ?? l.table_name}</div>
                    <div className="font-mono text-xs text-muted-foreground">{l.table_name}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{l.record_id}</TableCell>
                  <TableCell className="max-w-md pr-4 text-xs whitespace-normal">
                    {l.details ? (
                      <ActivityDetails action={l.action} details={l.details} />
                    ) : (
                      <span className="text-muted-foreground">
                        {l.changed_columns.length > 0 && (
                          <>
                            <span className="font-mono">{l.changed_columns.join(", ")}</span> değişti ·{" "}
                          </>
                        )}
                        içerik gizli
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {pageCount > 1 && (
          <div className="flex items-center justify-end gap-2 px-4">
            {sayfa > 1 ? (
              <Button variant="outline" size="sm" render={<Link href={pageHref(sayfa - 1)} />} nativeButton={false}>
                <ChevronLeft /> Önceki
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                <ChevronLeft /> Önceki
              </Button>
            )}
            <span className="text-sm text-muted-foreground tabular-nums">
              {Math.min(sayfa, pageCount)} / {pageCount}
            </span>
            {sayfa < pageCount ? (
              <Button variant="outline" size="sm" render={<Link href={pageHref(sayfa + 1)} />} nativeButton={false}>
                Sonraki <ChevronRight />
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Sonraki <ChevronRight />
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );

  const countOf = (r: RoleName) => roleCounts.find((c) => c.name === r)?.user_count ?? 0;

  const rolesTab = (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4" /> 1. Uygulama rolleri
          </CardTitle>
          <CardDescription>
            <code>roles</code> tablosu (CHECK: admin / editor / viewer). Her kullanıcının tek bir rolü vardır;
            procedure&apos;lar işlem öncesi rolü kontrol eder.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {(["admin", "editor", "viewer"] as RoleName[]).map((r) => (
            <div key={r} className="rounded-lg border p-4">
              <div className="mb-2 flex items-center justify-between">
                <Badge variant="secondary">{ROLE_LABELS[r]}</Badge>
                <span className="text-xs text-muted-foreground tabular-nums">{countOf(r)} kullanıcı</span>
              </div>
              <div className="font-mono text-xs text-muted-foreground">{r}</div>
              <p className="mt-2 text-sm">{ROLE_DESCRIPTIONS[r].summary}</p>
              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
                {ROLE_DESCRIPTIONS[r].can.map((c) => (
                  <li key={c}>{c}</li>
                ))}
                {ROLE_DESCRIPTIONS[r].cannot.map((c) => (
                  <li key={c} className="text-destructive/80">
                    Yapamaz: {c}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="size-4" /> 2. Paylaşım izinleri (koleksiyon başına)
          </CardTitle>
          <CardDescription>
            <code>collection_shares.permission</code> (CHECK: read / write). Koleksiyon sahibi her kullanıcıya ayrı izin
            verir.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2 font-medium">
              <ShieldCheck className="size-4" /> {PERMISSION_LABELS.owner}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Her şey: koleksiyon ayarları, alanlar, kayıtlar, paylaşım. <code>fn_is_collection_owner</code>
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2 font-medium">
              <Pencil className="size-4" /> {PERMISSION_LABELS.write} <span className="font-mono text-xs">write</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Kayıt ekler, düzenler, siler. <code>fn_can_write</code> — viewer rolü bu izinle de yazamaz.
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2 font-medium">
              <Eye className="size-4" /> {PERMISSION_LABELS.read} <span className="font-mono text-xs">read</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Sadece görüntüler. <code>fn_can_read</code>
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="size-4" /> 3. Veritabanı rolleri (PostgreSQL)
          </CardTitle>
          <CardDescription>
            <code>06_roles_grants.sql</code> — <code>CREATE ROLE</code> + <code>GRANT</code>. Uygulama bile
            veritabanında her şeyi yapamaz. Fonksiyonlar varsayılan olarak PUBLIC&apos;ten geri alınmıştır (REVOKE).
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Rol</TableHead>
                <TableHead>Kim kullanır</TableHead>
                <TableHead className="pr-4">Yetkiler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className="align-top">
                <TableCell className="pl-4 font-mono">ajanda_app</TableCell>
                <TableCell>Next.js uygulaması</TableCell>
                <TableCell className="pr-4 whitespace-normal">
                  <ul className="list-disc space-y-0.5 pl-4">
                    <li>Uygulama tablolarında SELECT, INSERT, UPDATE, DELETE</li>
                    <li>
                      <code>roles</code>: sadece SELECT (rol ekleyemez / silemez)
                    </li>
                    <li>
                      <code>activity_log</code>: sadece SELECT (günlüğü değiştiremez)
                    </li>
                    <li>Tüm fonksiyon ve procedure&apos;larda EXECUTE, sequence&apos;larda USAGE</li>
                  </ul>
                </TableCell>
              </TableRow>
              <TableRow className="align-top">
                <TableCell className="pl-4 font-mono">ajanda_readonly</TableCell>
                <TableCell>Rapor / analiz (DBeaver, pgAdmin)</TableCell>
                <TableCell className="pr-4 whitespace-normal">
                  <ul className="list-disc space-y-0.5 pl-4">
                    <li>Tablolarda sadece SELECT</li>
                    <li>
                      <code>users</code>: kolon bazında SELECT — <code>password_hash</code> okunamaz
                    </li>
                    <li>
                      <code>sessions</code>: hiç yetki yok
                    </li>
                    <li>
                      Sadece okuma fonksiyonlarında EXECUTE (<code>fn_search_items</code>,{" "}
                      <code>fn_dashboard_stats</code>, <code>fn_collection_summary</code>)
                    </li>
                  </ul>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Yönetim paneli</h1>
        <p className="text-sm text-muted-foreground">Kullanıcılar, roller ve veritabanı aktivite günlüğü.</p>
      </div>
      <AdminTabs key={tab} tab={tab} users={usersTab} log={logTab} roles={rolesTab} />
    </div>
  );
}
