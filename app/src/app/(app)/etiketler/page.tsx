import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TagRow, type TagRowData } from "@/components/tags/tag-row";

export const metadata: Metadata = { title: "Etiketler · Kişisel Ajanda" };

export default async function TagsPage() {
  const user = await requireUser();

  // Sadece kendi etiketlerim; her etiketin kaç kayıtta kullanıldığı
  const tags = await query<TagRowData>(
    `SELECT t.tag_id, t.name, count(it.item_id)::int AS item_count
     FROM tags t
     LEFT JOIN item_tags it ON it.tag_id = t.tag_id
     WHERE t.owner_id = $1
     GROUP BY t.tag_id, t.name
     ORDER BY t.name`,
    [user.user_id],
  );

  const totalUses = tags.reduce((s, t) => s + t.item_count, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Etiketler</h1>
        <p className="text-sm text-muted-foreground">
          Kayıtlarınıza eklediğiniz etiketler. Bir etikete tıklayınca o etiketli tüm kayıtlar aranır.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Etiketlerim</CardTitle>
          <CardDescription>
            {tags.length > 0
              ? `${tags.length} etiket · toplam ${totalUses} kullanım`
              : "Etiketler kayıt eklerken veya düzenlerken oluşturulur."}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {tags.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <Tags className="size-8 text-muted-foreground" />
              <p className="font-medium">Henüz etiketiniz yok</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Bir kayıt oluştururken veya düzenlerken etiket yazdığınızda burada görünür. Buradan yeniden
                adlandırabilir veya silebilirsiniz.
              </p>
            </div>
          ) : (
            <ul className="divide-y border-t">
              {tags.map((t) => (
                <TagRow key={t.tag_id} tag={t} canEdit={user.role_name !== "viewer"} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
