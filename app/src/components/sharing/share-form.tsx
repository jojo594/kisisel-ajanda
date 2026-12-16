"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { shareCollectionAction } from "@/actions/sharing";
import { PERMISSION_LABELS, type ActionState } from "@/lib/types";
import { settle } from "@/components/items/run-action";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PERMISSION_ITEMS = { read: PERMISSION_LABELS.read, write: PERMISSION_LABELS.write };

export function ShareForm({ collectionId }: { collectionId: number }) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<string>("read");
  // Kontrollü alanlar: React 19 form gönderiminden sonra formu sıfırlar; hata olursa girilen değer kaybolmasın
  const [state, formAction, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const res = await settle(shareCollectionAction(prev, fd));
    if (res?.ok) {
      toast.success("Koleksiyon paylaşıldı");
      setEmail("");
    }
    return res;
  }, undefined);

  return (
    <form action={formAction} className="grid gap-3">
      <input type="hidden" name="collection_id" value={collectionId} />
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="grid flex-1 gap-2">
          <Label htmlFor="share-email">Kullanıcının e-postası</Label>
          <Input
            id="share-email"
            name="email"
            type="email" placeholder="ornek@ajanda.local"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label>İzin</Label>
          <Select
            name="permission"
            items={PERMISSION_ITEMS}
            value={permission}
            onValueChange={(v) => setPermission(v ?? "read")}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="read">{PERMISSION_LABELS.read}</SelectItem>
              <SelectItem value="write">{PERMISSION_LABELS.write}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={pending}>
          <UserPlus /> {pending ? "Paylaşılıyor…" : "Paylaş"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Kişi zaten listedeyse izni güncellenir. Kullanıcının sistemde kayıtlı olması gerekir.
      </p>
    </form>
  );
}
