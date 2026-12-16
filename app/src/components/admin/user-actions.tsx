"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { deleteUserAction, setUserRoleAction } from "@/actions/admin";
import { ROLE_LABELS, type RoleName } from "@/lib/types";
import { settle } from "@/components/items/run-action";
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

const ROLE_ITEMS = ROLE_LABELS as Record<string, string>;
const ROLES: RoleName[] = ["admin", "editor", "viewer"];

export function RoleSelect({
  userId,
  name,
  role,
  disabled,
}: {
  userId: number;
  name: string;
  role: RoleName;
  disabled?: boolean;
}) {
  const [value, setValue] = useState<string>(role);
  const [pending, startTransition] = useTransition();

  function onChange(next: string | null) {
    if (!next || next === value) return;
    const prev = value;
    setValue(next);
    startTransition(async () => {
      const res = await settle(setUserRoleAction(userId, next));
      if (res?.error) {
        setValue(prev);
        toast.error(res.error);
      } else {
        toast.success(`${name} artık ${ROLE_ITEMS[next]}`);
      }
    });
  }

  return (
    <Select items={ROLE_ITEMS} value={value} onValueChange={onChange} disabled={disabled || pending}>
      <SelectTrigger size="sm" className="w-32" aria-label={`${name} rolü`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLES.map((r) => (
          <SelectItem key={r} value={r}>
            {ROLE_LABELS[r]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function DeleteUserButton({
  userId,
  name,
  email,
  collectionCount,
  disabled,
}: {
  userId: number;
  name: string;
  email: string;
  collectionCount: number;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function onConfirm() {
    startTransition(async () => {
      const res = await settle(deleteUserAction(userId));
      if (res?.error) toast.error(res.error);
      else {
        toast.success(`${name} silindi`);
        setOpen(false);
      }
    });
  }

  return (
    <>
      <Button
        size="icon-sm"
        variant="ghost"
        title={disabled ? "Kendi hesabınızı silemezsiniz" : "Kullanıcıyı sil"}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Trash2 className="text-destructive" />
        <span className="sr-only">Kullanıcıyı sil</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{name} silinsin mi?</DialogTitle>
            <DialogDescription>
              {email} hesabı kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              Kullanıcının <strong className="text-foreground">{collectionCount} koleksiyonu</strong> ve içindeki tüm
              kayıtlar, etiketleri, paylaşımları ve oturumları silinir (ON DELETE CASCADE).
            </li>
            <li>
              Başkalarının paylaşılan koleksiyonlarına eklediği kayıtlar <strong className="text-foreground">kalır</strong>;
              yalnızca “oluşturan” bilgisi boşalır (created_by → NULL).
            </li>
            <li>Aktivite günlüğündeki kayıtları silinmez, kullanıcı alanı boşalır.</li>
          </ul>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Vazgeç</DialogClose>
            <Button variant="destructive" onClick={onConfirm} disabled={pending}>
              {pending ? "Siliniyor…" : "Kalıcı olarak sil"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
