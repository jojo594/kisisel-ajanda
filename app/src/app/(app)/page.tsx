import Link from "next/link";
import { AlarmClock, AlertTriangle, BellRing, CalendarClock, FolderOpen, PartyPopper, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import type { CollectionSummary, ItemRow } from "@/lib/types";
import { PERMISSION_LABELS } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ReminderSeenButton } from "@/components/dashboard/action-buttons";
import { EmptyState } from "@/components/dashboard/empty-state";
import { writableCollectionIds, TODAY_LONG } from "@/components/dashboard/helpers";
import { ItemRowView } from "@/components/dashboard/item-row";
import { StatCards, type DashboardStats } from "@/components/dashboard/stat-cards";

type PendingReminder = {
  item_id: number;
  reminder_no: number;
  remind_at: Date;
  title: string;
  due_at: Date | null;
  can_write: boolean;
};

const isOpen = (i: ItemRow) => i.status === "todo" || i.status === "in_progress";

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Istanbul" }).format(new Date()),
  );
  if (hour < 6) return "İyi geceler";
  if (hour < 12) return "Günaydın";
  if (hour < 18) return "İyi günler";
  return "İyi akşamlar";
}

export default async function DashboardPage() {
  const user = await requireUser();

  // Tüm okumalar fn_* fonksiyonlarıyla: kullanıcının kendi + kendisiyle paylaşılan koleksiyonları
  const [stats, overdueRaw, upcomingRaw, reminders, collections] = await Promise.all([
    queryOne<DashboardStats>("SELECT * FROM fn_dashboard_stats($1)", [user.user_id]),
    query<ItemRow>("SELECT * FROM fn_search_items(p_user_id => $1, p_due_to => now())", [user.user_id]),
    query<ItemRow>(
      "SELECT * FROM fn_search_items(p_user_id => $1, p_due_from => now(), p_due_to => now() + INTERVAL '7 days')",
      [user.user_id],
    ),
    query<PendingReminder>(
      `SELECT r.*, fn_can_write($1, i.collection_id) AS can_write
       FROM fn_pending_reminders($1) r JOIN items i USING (item_id)
       ORDER BY r.remind_at`,
      [user.user_id],
    ),
    query<CollectionSummary>("SELECT * FROM fn_collection_summary($1)", [user.user_id]),
  ]);

  const overdue = overdueRaw.filter(isOpen);
  const upcoming = upcomingRaw.filter(isOpen);
  const writable = writableCollectionIds(user, collections);
  const firstName = user.full_name.split(" ")[0];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm capitalize text-muted-foreground">{TODAY_LONG()}</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {greeting()}, {firstName}
          </h1>
        </div>
        <Link href="/ara" className={buttonVariants({ variant: "outline" })}>
          Kayıtlarda ara
        </Link>
      </header>

      {stats && <StatCards stats={stats} />}

      {reminders.length > 0 && (
        <Card className="bg-linear-to-b from-amber-400/10 to-amber-400/10 ring-amber-300/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BellRing className="size-4 text-amber-300" /> Hatırlatıcılar
            </CardTitle>
            <CardDescription>Zamanı gelmiş {reminders.length} hatırlatıcı</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <ul className="divide-y">
              {reminders.map((r) => (
                <li key={`${r.item_id}-${r.reminder_no}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <Link href={`/kayitlar/${r.item_id}`} className="font-medium wrap-anywhere hover:underline underline-offset-4">
                      {r.title}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      <AlarmClock className="mr-1 inline size-3.5 align-[-2px]" />
                      {formatDateTime(r.remind_at)}
                      {r.due_at && <> · bitiş {formatDateTime(r.due_at)}</>}
                    </p>
                  </div>
                  {r.can_write && <ReminderSeenButton itemId={r.item_id} reminderNo={r.reminder_no} />}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card id="gecikmis" className={overdue.length > 0 ? "ring-red-400/35" : undefined}>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className={overdue.length > 0 ? "size-4 text-red-400" : "size-4 text-muted-foreground"} />
              Gecikmiş
            </CardTitle>
            <CardDescription>Bitiş tarihi geçmiş açık işler</CardDescription>
            <CardAction>
              <Badge variant={overdue.length > 0 ? "destructive" : "secondary"}>{overdue.length}</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            {overdue.length === 0 ? (
              <EmptyState icon={PartyPopper} title="Gecikmiş iş yok">
                Her şey yolunda, böyle devam.
              </EmptyState>
            ) : (
              <ul className="divide-y">
                {overdue.map((i) => (
                  <ItemRowView key={i.item_id} item={i} canWrite={writable.has(i.collection_id)} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="size-4 text-muted-foreground" /> Yaklaşan (7 gün)
            </CardTitle>
            <CardDescription>Önümüzdeki bir hafta içinde bitecek işler</CardDescription>
            <CardAction>
              <Badge variant="secondary">{upcoming.length}</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            {upcoming.length === 0 ? (
              <EmptyState icon={CalendarClock} title="Yaklaşan iş yok">
                Önümüzdeki 7 gün için bitiş tarihi olan açık bir kayıt bulunmuyor.
              </EmptyState>
            ) : (
              <ul className="divide-y">
                {upcoming.map((i) => (
                  <ItemRowView key={i.item_id} item={i} canWrite={writable.has(i.collection_id)} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Koleksiyonlar</h2>
          {user.role_name !== "viewer" && (
            <Link href="/koleksiyon/yeni" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              <Plus /> Yeni koleksiyon
            </Link>
          )}
        </div>
        {collections.length === 0 ? (
          <Card>
            <EmptyState icon={FolderOpen} title="Henüz koleksiyon yok">
              {user.role_name === "viewer"
                ? "Seninle paylaşılan bir koleksiyon olduğunda burada görünecek."
                : "“Okul”, “Spor” gibi bir koleksiyon oluşturarak başla."}
            </EmptyState>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {collections.map((c) => {
              const active = c.item_count - c.open_count - c.done_count; // iptal edilenler
              const base = c.item_count - active;
              const pct = base > 0 ? Math.round((100 * c.done_count) / base) : 0;
              return (
                <Link key={c.collection_id} href={`/koleksiyon/${c.collection_id}`} className="block rounded-xl">
                  <Card size="sm" className="h-full transition-colors hover:bg-muted/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <span className="size-3 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.name}
                      </CardTitle>
                      <CardDescription className="line-clamp-1">
                        {c.my_permission === "owner"
                          ? c.description || "Açıklama yok"
                          : `${c.owner_name} paylaştı · ${PERMISSION_LABELS[c.my_permission]}`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>
                          <span className="font-medium text-foreground">{c.open_count}</span> açık ·{" "}
                          <span className="font-medium text-foreground">{c.done_count}</span> tamamlandı
                        </span>
                        <span className="tabular-nums">%{pct}</span>
                      </div>
                      <Progress value={pct} aria-label={`${c.name} ilerleme`} />
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
