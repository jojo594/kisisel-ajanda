import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, History } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PriorityBadge, StatusBadge } from "@/components/shared/item-badges";
import {
  getChecklist,
  getFields,
  getItem,
  getItemActivity,
  getItemFieldValues,
  getItemTags,
  getReminders,
  type FieldValue,
} from "@/components/collections/data";
import { DueDate } from "@/components/items/item-meta";
import { ActivityList } from "@/components/items/activity-list";
import {
  ChecklistEditor,
  FieldValuesForm,
  ItemActions,
  ItemEditForm,
  RemindersEditor,
  TagsEditor,
} from "@/components/items/item-detail-forms";

export default async function ItemPage(props: PageProps<"/kayitlar/[id]">) {
  const user = await requireUser();
  const { id } = await props.params;
  const itemId = Number(id);

  // getItem: fn_can_read kontrollü; başkasının kaydı → 404
  const item = await getItem(user.user_id, itemId);
  if (!item) notFound();
  const canWrite = item.can_write;

  const [fields, valueRows, checklist, tags, reminders, activity] = await Promise.all([
    getFields(user.user_id, item.collection_id),
    getItemFieldValues(itemId),
    getChecklist(itemId),
    getItemTags(user.user_id, itemId),
    getReminders(itemId),
    getItemActivity(itemId),
  ]);
  const values: Record<number, FieldValue> = {};
  for (const v of valueRows) values[v.field_id] = v;
  const fieldNames: Record<number, string> = {};
  for (const f of fields) fieldNames[f.field_id] = f.name;

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb */}
      <nav className="flex min-w-0 items-center gap-1 text-sm text-muted-foreground" aria-label="Konum">
        <Link href={`/koleksiyon/${item.collection_id}`} className="inline-flex max-w-1/2 shrink-0 items-center gap-1.5 hover:text-foreground">
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.collection_color }} />
          <span className="truncate">{item.collection_name}</span>
        </Link>
        <ChevronRight className="size-4 shrink-0" />
        <span className="min-w-0 truncate text-foreground">{item.title}</span>
      </nav>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{item.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <StatusBadge status={item.status} />
            <PriorityBadge priority={item.priority} />
            {item.due_at && <DueDate due={item.due_at} status={item.status} className="text-sm" />}
            {!canWrite && <Badge variant="outline">Salt okunur</Badge>}
          </div>
        </div>
        {canWrite && <ItemActions item={item} />}
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Bilgiler</CardTitle>
            </CardHeader>
            <CardContent>
              <ItemEditForm item={item} canWrite={canWrite} />
            </CardContent>
          </Card>

          {fields.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Özel alanlar</CardTitle>
                <CardDescription>{item.collection_name} koleksiyonuna özel alanlar.</CardDescription>
              </CardHeader>
              <CardContent>
                <FieldValuesForm itemId={itemId} fields={fields} values={values} canWrite={canWrite} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Alt adımlar</CardTitle>
              <CardDescription>Hepsi işaretlenince kayıt otomatik olarak tamamlanır.</CardDescription>
            </CardHeader>
            <CardContent>
              <ChecklistEditor itemId={itemId} lines={checklist} canWrite={canWrite} />
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Etiketler</CardTitle>
            </CardHeader>
            <CardContent>
              <TagsEditor itemId={itemId} tags={tags} canWrite={canWrite} />
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>Hatırlatıcılar</CardTitle>
            </CardHeader>
            <CardContent>
              <RemindersEditor itemId={itemId} reminders={reminders} canWrite={canWrite} />
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>Ayrıntılar</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">Oluşturan</dt>
                <dd>{item.created_by_name ?? "Silinmiş kullanıcı"}</dd>
                <dt className="text-muted-foreground">Oluşturulma</dt>
                <dd>{formatDateTime(item.created_at)}</dd>
                <dt className="text-muted-foreground">Güncellenme</dt>
                <dd>{formatDateTime(item.updated_at)}</dd>
                <dt className="text-muted-foreground">Tamamlanma</dt>
                <dd>{item.completed_at ? formatDateTime(item.completed_at) : "–"}</dd>
              </dl>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <History className="size-4" /> Geçmiş
              </CardTitle>
              <CardDescription>Trigger&apos;ların tuttuğu aktivite günlüğü</CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityList rows={activity} fieldNames={fieldNames} />
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
