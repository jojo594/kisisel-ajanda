import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { updateCollectionAction } from "@/actions/collections";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCollection, getFields } from "@/components/collections/data";
import { CollectionForm } from "@/components/collections/collection-form";
import { FieldsManager } from "@/components/collections/fields-manager";
import { DeleteCollection } from "@/components/collections/delete-collection";

export default async function CollectionSettingsPage(props: PageProps<"/koleksiyon/[id]/ayarlar">) {
  const user = await requireUser();
  const { id } = await props.params;
  const collectionId = Number(id);

  // Ayarlar sadece sahibe açık (izleyici rolü sahibi olsa da değiştiremez); diğer herkes için sayfa yok
  const collection = await getCollection(user.user_id, collectionId);
  if (!collection || collection.my_permission !== "owner" || user.role_name === "viewer") notFound();
  const fields = await getFields(user.user_id, collectionId);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <Link
          href={`/koleksiyon/${collectionId}`}
          className="inline-flex max-w-full items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">{collection.name}</span>
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Koleksiyon ayarları</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Genel</CardTitle>
          <CardDescription>Koleksiyonun adı, açıklaması ve rengi.</CardDescription>
        </CardHeader>
        <CardContent>
          <CollectionForm
            action={updateCollectionAction.bind(null, collectionId)}
            defaults={{ name: collection.name, description: collection.description, color: collection.color }}
            submitLabel="Kaydet"
            successMessage="Koleksiyon güncellendi"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Özel alanlar</CardTitle>
          <CardDescription>
            Bu koleksiyondaki her kayıtta görünecek alanlar. Liste görünümünde her alan bir kolon olur.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldsManager collectionId={collectionId} fields={fields} />
        </CardContent>
      </Card>

      <Card className="ring-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive">Tehlikeli bölge</CardTitle>
          <CardDescription>Koleksiyonu ve içindeki her şeyi kalıcı olarak siler.</CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteCollection collectionId={collectionId} name={collection.name} itemCount={collection.item_count} />
        </CardContent>
      </Card>
    </div>
  );
}
