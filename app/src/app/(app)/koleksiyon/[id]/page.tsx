import Link from "next/link";
import { notFound } from "next/navigation";
import { Inbox, KanbanSquare, List, Settings, Share2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PERMISSION_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  getCollection,
  getCollectionFieldValues,
  getCollectionItems,
  getFields,
  type FieldValue,
} from "@/components/collections/data";
import { CreateItemDialog } from "@/components/items/create-item-dialog";
import { ItemTable } from "@/components/items/item-table";
import { ItemBoard } from "@/components/items/item-board";

export default async function CollectionPage(props: PageProps<"/koleksiyon/[id]">) {
  const user = await requireUser();
  const { id } = await props.params;
  const { view } = await props.searchParams;
  const collectionId = Number(id);

  // fn_collection_summary sadece kullanıcının görebildiği koleksiyonları döndürür
  const collection = await getCollection(user.user_id, collectionId);
  if (!collection) notFound();

  const [fields, items, valueRows] = await Promise.all([
    getFields(user.user_id, collectionId),
    getCollectionItems(user.user_id, collectionId),
    getCollectionFieldValues(user.user_id, collectionId),
  ]);
  const values: Record<string, FieldValue> = {};
  for (const v of valueRows) values[`${v.item_id}:${v.field_id}`] = v;

  const isOwner = collection.my_permission === "owner";
  const canWrite = user.role_name !== "viewer" && collection.my_permission !== "read";
  const canManage = isOwner && user.role_name !== "viewer"; // izleyici, sahibi olsa da değiştiremez
  const board = view === "pano";

  return (
    <div className="flex flex-col gap-6">
      {/* Başlık */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-1.5 size-4 shrink-0 rounded-full" style={{ backgroundColor: collection.color }} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="min-w-0 text-2xl font-semibold tracking-tight wrap-anywhere">{collection.name}</h1>
              <Badge variant={isOwner ? "secondary" : "outline"}>{PERMISSION_LABELS[collection.my_permission]}</Badge>
              {!canWrite && <Badge variant="outline">Salt okunur</Badge>}
            </div>
            {collection.description && <p className="mt-1 text-muted-foreground wrap-anywhere">{collection.description}</p>}
            <p className="mt-1 text-sm text-muted-foreground">
              {!isOwner && <>Sahibi: {collection.owner_name} · </>}
              {collection.item_count} kayıt · {collection.open_count} açık · {collection.done_count} tamamlandı
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {canManage && (
            <>
              <Link href={`/koleksiyon/${collectionId}/ayarlar`} className={buttonVariants({ variant: "outline" })}>
                <Settings /> Ayarlar
              </Link>
              <Link href={`/koleksiyon/${collectionId}/paylasim`} className={buttonVariants({ variant: "outline" })}>
                <Share2 /> Paylaş
              </Link>
            </>
          )}
          {!isOwner && (
            <Link href={`/koleksiyon/${collectionId}/paylasim`} className={buttonVariants({ variant: "outline" })}>
              <Share2 /> Paylaşım bilgisi
            </Link>
          )}
          {canWrite && <CreateItemDialog collectionId={collectionId} collectionName={collection.name} fields={fields} />}
        </div>
      </header>

      {/* Görünüm seçimi */}
      <nav className="inline-flex w-fit items-center rounded-lg bg-muted p-[3px] text-sm" aria-label="Görünüm">
        <ViewLink href={`/koleksiyon/${collectionId}`} active={!board}>
          <List className="size-4" /> Liste
        </ViewLink>
        <ViewLink href={`/koleksiyon/${collectionId}?view=pano`} active={board}>
          <KanbanSquare className="size-4" /> Pano
        </ViewLink>
      </nav>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <Inbox className="size-10 text-muted-foreground/60" />
          <div>
            <p className="font-medium">Bu koleksiyonda henüz kayıt yok</p>
            <p className="text-sm text-muted-foreground">
              {canWrite
                ? "“Yeni kayıt” ile ilk görevini, notunu ya da etkinliğini ekle."
                : "Koleksiyon sahibi kayıt eklediğinde burada görünecek."}
            </p>
          </div>
          {canWrite && <CreateItemDialog collectionId={collectionId} collectionName={collection.name} fields={fields} />}
        </div>
      ) : board ? (
        <ItemBoard items={items} canWrite={canWrite} />
      ) : (
        <ItemTable items={items} fields={fields} values={values} />
      )}

      {canManage && fields.length === 0 && (
        <p className="text-sm text-muted-foreground">
          İpucu: Bu koleksiyona özel alanlar (ör. “Ders”, “Mesafe (km)”) eklemek için{" "}
          <Link href={`/koleksiyon/${collectionId}/ayarlar`} className="text-foreground underline underline-offset-4">
            ayarlara
          </Link>{" "}
          git.
        </p>
      )}
    </div>
  );
}

function ViewLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-3 font-medium transition",
        active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
