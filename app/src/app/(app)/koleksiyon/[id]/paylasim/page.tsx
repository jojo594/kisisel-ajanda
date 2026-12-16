import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Info, Pencil, Share2, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { PERMISSION_LABELS, ROLE_LABELS, type RoleName, type SharePermission } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShareForm } from "@/components/sharing/share-form";
import { LeaveShareButton, SharePermissionSelect, UnshareButton } from "@/components/sharing/share-row-actions";

export const metadata: Metadata = { title: "Paylaşım · Kişisel Ajanda" };

type CollectionRow = {
  collection_id: number;
  name: string;
  color: string;
  owner_id: number;
  owner_name: string;
  owner_email: string;
};

type ShareRow = {
  user_id: number;
  full_name: string;
  email: string;
  role_name: RoleName;
  permission: SharePermission;
  shared_at: Date;
};

type MyShare = { permission: SharePermission; shared_at: Date };

export default async function SharingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  const collectionId = Number(id);

  // Okuma yetkisi yoksa (sahip veya paylaşılan değilse) koleksiyon hiç dönmez → 404
  const collection = await queryOne<CollectionRow>(
    `SELECT c.collection_id, c.name, c.color, c.owner_id,
            u.full_name AS owner_name, u.email AS owner_email
     FROM collections c
     JOIN users u ON u.user_id = c.owner_id
     WHERE c.collection_id = $1
       AND fn_can_read($2, c.collection_id)`,
    [collectionId, user.user_id],
  );
  if (!collection) notFound();

  const isOwner = collection.owner_id === user.user_id;
  if (isOwner && user.role_name === "viewer") notFound(); // izleyici paylaşım yönetemez

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href={`/koleksiyon/${collection.collection_id}`}
          className="inline-flex max-w-full items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">{collection.name}</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="size-3.5 rounded-full" style={{ backgroundColor: collection.color }} />
          <h1 className="text-2xl font-semibold">Paylaşım</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          “{collection.name}” koleksiyonuna kimlerin erişebileceğini yönetin.
        </p>
      </div>

      {isOwner ? (
        <OwnerView collectionId={collection.collection_id} />
      ) : (
        <RecipientView collection={collection} userId={user.user_id} viewer={user.role_name === "viewer"} />
      )}

      <PermissionLegend />
    </div>
  );
}

async function OwnerView({ collectionId }: { collectionId: number }) {
  const shares = await query<ShareRow>(
    `SELECT u.user_id, u.full_name, u.email, r.name AS role_name, s.permission, s.shared_at
     FROM collection_shares s
     JOIN users u ON u.user_id = s.user_id
     JOIN roles r ON r.role_id = u.role_id
     WHERE s.collection_id = $1
     ORDER BY s.shared_at, u.full_name`,
    [collectionId],
  );

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="size-4" /> Yeni kişiyle paylaş
          </CardTitle>
          <CardDescription>Koleksiyonu sistemde kayıtlı bir kullanıcıyla e-posta adresiyle paylaşın.</CardDescription>
        </CardHeader>
        <CardContent>
          <ShareForm collectionId={collectionId} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="size-4" /> Erişimi olanlar
          </CardTitle>
          <CardDescription>
            {shares.length === 0 ? "Bu koleksiyon henüz kimseyle paylaşılmadı." : `${shares.length} kişiyle paylaşıldı.`}
          </CardDescription>
        </CardHeader>
        {shares.length > 0 && (
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Kişi</TableHead>
                  <TableHead>Rolü</TableHead>
                  <TableHead>İzin</TableHead>
                  <TableHead>Paylaşım tarihi</TableHead>
                  <TableHead className="pr-4 text-right">
                    <span className="sr-only">İşlemler</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shares.map((s) => (
                  <TableRow key={s.user_id}>
                    <TableCell className="pl-4">
                      <div className="font-medium">{s.full_name}</div>
                      <div className="text-xs text-muted-foreground">{s.email}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{ROLE_LABELS[s.role_name]}</Badge>
                    </TableCell>
                    <TableCell>
                      <SharePermissionSelect
                        // izin formdan değişirse seçim kutusu yeni değerle kurulsun
                        key={s.permission}
                        collectionId={collectionId} email={s.email} permission={s.permission} />
                      {s.role_name === "viewer" && s.permission === "write" && (
                        <p className="mt-1 max-w-48 text-xs whitespace-normal text-amber-300">
                          İzleyici rolünde olduğu için yine de yazamaz.
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(s.shared_at)}</TableCell>
                    <TableCell className="pr-4 text-right">
                      <UnshareButton collectionId={collectionId} userId={s.user_id} name={s.full_name} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
    </>
  );
}

async function RecipientView({
  collection,
  userId,
  viewer,
}: {
  collection: CollectionRow;
  userId: number;
  viewer: boolean;
}) {
  const mine = await queryOne<MyShare>(
    "SELECT permission, shared_at FROM collection_shares WHERE collection_id = $1 AND user_id = $2",
    [collection.collection_id, userId],
  );
  if (!mine) notFound();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bu koleksiyon sizinle paylaşıldı</CardTitle>
        <CardDescription>Paylaşım ayarlarını yalnızca koleksiyonun sahibi değiştirebilir.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">Sahibi</dt>
            <dd className="font-medium">{collection.owner_name}</dd>
            <dd className="text-xs text-muted-foreground">{collection.owner_email}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">İzniniz</dt>
            <dd className="mt-0.5">
              <Badge variant="secondary">
                {mine.permission === "write" ? <Pencil /> : <Eye />}
                {PERMISSION_LABELS[mine.permission]}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Paylaşım tarihi</dt>
            <dd>{formatDateTime(mine.shared_at)}</dd>
          </div>
        </dl>
        {viewer && mine.permission === "write" && (
          <Alert>
            <Info />
            <AlertDescription>
              Rolünüz “İzleyici” olduğu için yazma izniniz olsa bile bu koleksiyonda değişiklik yapamazsınız.
            </AlertDescription>
          </Alert>
        )}
        <LeaveShareButton collectionId={collection.collection_id} collectionName={collection.name} />
      </CardContent>
    </Card>
  );
}

function PermissionLegend() {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Info className="size-4" /> İzinler ne anlama geliyor?
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex gap-2">
          <Eye className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div>
            <div className="font-medium">{PERMISSION_LABELS.read} (read)</div>
            <p className="text-muted-foreground">Koleksiyonu, kayıtları ve alan değerlerini görür; değiştiremez.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Pencil className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div>
            <div className="font-medium">{PERMISSION_LABELS.write} (write)</div>
            <p className="text-muted-foreground">
              Kayıt ekler, düzenler, siler. Koleksiyon ayarları, alanlar ve paylaşım yalnızca sahibindedir. İzleyici
              rolündeki kullanıcılar bu izinle de yazamaz.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
