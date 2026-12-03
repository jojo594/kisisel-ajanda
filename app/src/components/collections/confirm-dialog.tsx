"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Props = {
  /** Tetikleyici buton (render prop olarak verilir) */
  trigger: React.ReactElement;
  triggerLabel: React.ReactNode;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  /** Verilirse kullanıcı bu metni yazmadan onay butonu açılmaz */
  confirmText?: string;
  /** true dönerse pencere kapanır */
  onConfirm: () => Promise<boolean | void>;
};

/** Silme gibi geri alınamaz işlemler için onay penceresi */
export function ConfirmDialog({
  trigger,
  triggerLabel,
  title,
  description,
  confirmLabel = "Sil",
  confirmText,
  onConfirm,
}: Props) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, startTransition] = useTransition();
  const blocked = confirmText !== undefined && typed.trim() !== confirmText;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setTyped("");
      }}
    >
      <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {confirmText !== undefined && (
          <div className="grid gap-1.5">
            <Label htmlFor="confirm-text">
              Onaylamak için <span className="font-semibold">{confirmText}</span> yazın
            </Label>
            <Input id="confirm-text" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Vazgeç</DialogClose>
          <Button
            variant="destructive"
            disabled={pending || blocked}
            onClick={() =>
              startTransition(async () => {
                const ok = await onConfirm();
                if (ok !== false) setOpen(false);
              })
            }
          >
            {pending ? "Bekleyin…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
