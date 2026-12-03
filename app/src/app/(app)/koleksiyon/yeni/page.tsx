import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createCollectionAction } from "@/actions/collections";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CollectionForm } from "@/components/collections/collection-form";

export const metadata = { title: "Yeni koleksiyon · Kişisel Ajanda" };

export default async function NewCollectionPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Pano
      </Link>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Yeni koleksiyon</CardTitle>
          <CardDescription>
            Koleksiyon, kayıtlarını grupladığın bir liste. Oluşturduktan sonra ayarlardan kendi alanlarını
            (metin, sayı, tarih, onay kutusu, seçim) ekleyebilirsin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {user.role_name === "viewer" ? (
            <Alert>
              <AlertTitle>Koleksiyon oluşturamazsın</AlertTitle>
              <AlertDescription>
                Hesabın izleyici rolünde; sadece seninle paylaşılan koleksiyonları görüntüleyebilirsin.
              </AlertDescription>
            </Alert>
          ) : (
            <CollectionForm action={createCollectionAction} submitLabel="Koleksiyonu oluştur" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
