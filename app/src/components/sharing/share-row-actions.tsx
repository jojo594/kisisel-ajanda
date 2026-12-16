"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { UserMinus } from "lucide-react";
import { changeSharePermissionAction, leaveShareAction, unshareAction } from "@/actions/sharing";
import { PERMISSION_LABELS, type SharePermission } from "@/lib/types";
import { runAction, settle } from "@/components/items/run-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PERMISSION_ITEMS = { read: PERMISSION_LABELS.read, write: PERMISSION_LABELS.write };

export function SharePermissionSelect({
  collectionId,
  email,
  permission,
}: {
  collectionId: number;
  email: string;
  permission: SharePermission;
}) {
  const [value, setValue] = useState<string>(permission);
  const [pending, startTransition] = useTransition();

  function onChange(next: string | null) {
    if (!next || next === value) return;
    const prev = value;
    setValue(next);
    startTransition(async () => {
      const res = await settle(changeSharePermissionAction(collectionId, email, next));
      if (res?.error) {
        setValue(prev);
        toast.error(res.error);
      } else {
        toast.success(`İzin güncellendi: ${PERMISSION_ITEMS[next as SharePermission]}`);
      }
    });
  }

  return (
    <Select items={PERMISSION_ITEMS} value={value} onValueChange={onChange} disabled={pending}>
      <SelectTrigger size="sm" className="w-40" aria-label="İzin">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="read">{PERMISSION_LABELS.read}</SelectItem>
        <SelectItem value="write">{PERMISSION_LABELS.write}</SelectItem>
      </SelectContent>
    </Select>
  );
}

export function UnshareButton({
  collectionId,
  userId,
  name,
}: {
  collectionId: number;
  userId: number;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function onConfirm() {
    startTransition(async () => {
      const res = await settle(unshareAction(collectionId, userId));
      if (res?.error) toast.error(res.error);
      else {
        toast.success(`${name} paylaşımdan çıkarıldı`);
        setOpen(false);
      }
    });
  }

  return (
    <>
      <Button size="icon-sm" variant="ghost" title="Paylaşımı kaldır" onClick={() => setOpen(true)}>
        <UserMinus className="text-destructive" />
        <span className="sr-only">Paylaşımı kaldır</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Paylaşım kaldırılsın mı?</DialogTitle>
            <DialogDescription>
              {name} bu koleksiyonu artık göremeyecek. Daha önce eklediği kayıtlar koleksiyonda kalır.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Vazgeç</DialogClose>
            <Button variant="destructive" onClick={onConfirm} disabled={pending}>
              {pending ? "Kaldırılıyor…" : "Kaldır"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function LeaveShareButton({ collectionId, collectionName }: { collectionId: number; collectionName: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function onConfirm() {
    startTransition(async () => {
      // Başarılı olursa action "/" adresine yönlendirir
      await runAction(leaveShareAction(collectionId), "Paylaşımdan ayrıldın");
    });
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        <UserMinus /> Paylaşımdan ayrıl
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Paylaşımdan ayrılmak istiyor musunuz?</DialogTitle>
            <DialogDescription>
              “{collectionName}” koleksiyonuna erişiminiz kalkacak. Tekrar erişmek için sahibinin sizinle yeniden
              paylaşması gerekir.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Vazgeç</DialogClose>
            <Button variant="destructive" onClick={onConfirm} disabled={pending}>
              {pending ? "Ayrılıyor…" : "Ayrıl"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

