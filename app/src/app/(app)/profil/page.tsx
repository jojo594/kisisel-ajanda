import type { Metadata } from "next";
import { CalendarDays, CheckCircle2, FolderOpen, History, KeyRound, ListTodo, Palette, Share2, ShieldCheck, Tags, XCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ProfileForm } from "@/components/profile/profile-form";
import { PasswordForm } from "@/components/profile/password-form";
import { ThemePicker } from "@/components/profile/theme-picker";
import { ROLE_DESCRIPTIONS } from "@/components/profile/role-info";
import { ACTION_CLASS, ACTION_LABELS, TABLE_LABELS, recordTitle } from "@/components/admin/activity-format";

export const metadata: Metadata = { title: "Profil · Kişisel Ajanda" };

type ProfileRow = {
  created_at: Date;
  own_collections: number;
  items_created: number;
  shared_with_me: number;
  tag_count: number;
};

type MyActivity = {
  log_id: number;
  table_name: string;
  record_id: string;
  action: string;
  details: Record<string, unknown> | null;
  changed_at: Date;
};

export default async function ProfilePage() {
  const user = await requireUser();

  // password_hash bilinçli olarak seçilmiyor
  const profile = await queryOne<ProfileRow>(
    `SELECT u.created_at,
            (SELECT count(*) FROM collections c       WHERE c.owner_id  = u.user_id) AS own_collections,
            (SELECT count(*) FROM items i             WHERE i.created_by = u.user_id) AS items_created,
            (SELECT count(*) FROM collection_shares s WHERE s.user_id   = u.user_id) AS shared_with_me,
            (SELECT count(*) FROM tags t              WHERE t.owner_id  = u.user_id) AS tag_count
     FROM users u
     WHERE u.user_id = $1`,
    [user.user_id],
  );

  // Sadece kendi yaptığım işlemler (trigger'ların yazdığı günlükten)
  const activity = await query<MyActivity>(
    `SELECT log_id, table_name, record_id, action, details, changed_at
     FROM activity_log l
     WHERE user_id = $1
       -- admin bir kullanıcı silince CASCADE ile giden içerik gösterilmez (aynı transaction = aynı changed_at)
       AND (table_name = 'users' OR NOT EXISTS (
             SELECT 1 FROM activity_log d
             WHERE d.user_id = l.user_id AND d.table_name = 'users' AND d.action = 'DELETE'
               AND d.changed_at = l.changed_at))
     ORDER BY changed_at DESC, log_id DESC
     LIMIT 10`,
    [user.user_id],
  );

  const role = ROLE_DESCRIPTIONS[user.role_name];
  const stats = [
    { label: "Koleksiyonlarım", value: profile?.own_collections ?? 0, icon: FolderOpen },
    { label: "Eklediğim kayıtlar", value: profile?.items_created ?? 0, icon: ListTodo },
    { label: "Benimle paylaşılan", value: profile?.shared_with_me ?? 0, icon: Share2 },
    { label: "Etiketlerim", value: profile?.tag_count ?? 0, icon: Tags },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Profil</h1>
        <p className="text-sm text-muted-foreground">Hesap bilgileriniz, yetkileriniz ve güvenlik ayarlarınız.</p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-6 md:flex-row md:items-start">
          <div className="flex items-center gap-4 md:w-1/3">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">
              {initials(user.full_name)}
            </div>
            <div className="min-w-0">
              <div className="truncate text-lg font-semibold">{user.full_name}</div>
              <div className="truncate text-sm text-muted-foreground">{user.email}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" />
                Üyelik: {formatDate(profile?.created_at)}
              </div>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-lg border p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <s.icon className="size-3.5" />
                  {s.label}
                </div>
                <div className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card id="tema">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="size-4" />
            Tema
          </CardTitle>
          <CardDescription>Seçiminiz hesabınıza kaydedilir, her cihazda aynı görünür (sp_set_theme).</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemePicker current={user.theme} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4" />
            Rolüm: <Badge variant="secondary">{ROLE_LABELS[user.role_name]}</Badge>
          </CardTitle>
          <CardDescription>{role.summary}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-medium">Yapabilecekleriniz</div>
            <ul className="space-y-1.5">
              {role.can.map((c) => (
                <li key={c} className="flex gap-2 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-400" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium">Yapamayacaklarınız</div>
            <ul className="space-y-1.5">
              {role.cannot.map((c) => (
                <li key={c} className="flex gap-2 text-sm">
                  <XCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Rolünüzü yalnızca bir yönetici değiştirebilir. Yetki kontrolleri veritabanındaki procedure&apos;larda
            (fn_can_read / fn_can_write) yapılır.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Hesap bilgileri</CardTitle>
            <CardDescription>Ad soyad ve e-posta adresinizi güncelleyin (sp_update_profile).</CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm fullName={user.full_name} email={user.email} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4" />
              Şifre değiştir
            </CardTitle>
            <CardDescription>Mevcut şifreniz veritabanında doğrulanır (sp_change_password).</CardDescription>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4" />
            Güvenlik
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Şifreniz hiçbir yerde düz metin olarak saklanmaz. Veritabanında <code>pgcrypto</code> eklentisiyle{" "}
            <strong className="text-foreground">bcrypt</strong> algoritması kullanılarak, her kullanıcıya özel rastgele bir
            tuzla (<code>crypt(şifre, gen_salt(&apos;bf&apos;))</code>) hash&apos;lenir.
          </p>
          <p>
            Giriş yaparken ve şifre değiştirirken kontrol uygulamada değil, veritabanında yapılır (
            <code>fn_login</code>, <code>sp_change_password</code>). Uygulama şifre hash&apos;ini hiçbir zaman okumaz; salt
            okunur veritabanı rolü (<code>ajanda_readonly</code>) ise bu kolonu göremez.
          </p>
          <p>Oturumlar 7 gün geçerlidir ve şifre değiştiğinde hepsi silinir.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="size-4" />
            Son etkinliklerim
          </CardTitle>
          <CardDescription>Veritabanı trigger&apos;larının sizin adınıza kaydettiği son 10 işlem.</CardDescription>
        </CardHeader>
        <CardContent>
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">Henüz kayıtlı bir işleminiz yok.</p>
          ) : (
            <ul>
              {activity.map((a, i) => {
                const title = recordTitle(a.details);
                return (
                  <li key={a.log_id}>
                    {i > 0 && <Separator className="my-2" />}
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge className={ACTION_CLASS[a.action]}>{ACTION_LABELS[a.action] ?? a.action}</Badge>
                      <span className="font-medium">{TABLE_LABELS[a.table_name] ?? a.table_name}</span>
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">
                        {title ? `“${title}”` : `#${a.record_id}`}
                        {a.action === "UPDATE" && a.details && ` · ${Object.keys(a.details).join(", ")}`}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">{formatDateTime(a.changed_at)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase("tr-TR"))
    .join("");
}
