"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Hash, Pencil, Trash2, X } from "lucide-react";
import { deleteTagAction, renameTagAction } from "@/actions/tags";
import type { ActionState } from "@/lib/types";
import { settle } from "@/components/items/run-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type TagRowData = { tag_id: number; name: string; item_count: number };

export function TagRow({ tag, canEdit }: { tag: TagRowData; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, startDelete] = useTransition();

  function onDelete() {
    startDelete(async () => {
      const res = await settle(deleteTagAction(tag.tag_id));
      if (res?.error) toast.error(res.error);
      else {
        toast.success(`#${tag.name} silindi`);
        setConfirmOpen(false);
      }
    });
  }

  return (
    <li className="flex min-h-14 items-center gap-3 px-4 py-2.5">
      <Hash className="size-4 shrink-0 text-muted-foreground" />
      {editing ? (
        <RenameForm tag={tag} onDone={() => setEditing(false)} />
      ) : (
        <>
          <Link href={`/ara?etiket=${tag.tag_id}`} className="min-w-0 flex-1 truncate font-medium hover:underline">
            {tag.name}
          </Link>
          <Badge variant="secondary" className="tabular-nums">
            {tag.item_count} kayıt
          </Badge>
          {canEdit && (
            <div className="flex gap-1">
              <Button size="icon-sm" variant="ghost" title="Yeniden adlandır" onClick={() => setEditing(true)}>
                <Pencil />
                <span className="sr-only">Yeniden adlandır</span>
              </Button>
              <Button size="icon-sm" variant="ghost" title="Sil" onClick={() => setConfirmOpen(true)}>
                <Trash2 className="text-destructive" />
                <span className="sr-only">Sil</span>
              </Button>
            </div>
          )}
        </>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>#{tag.name} etiketi silinsin mi?</DialogTitle>
            <DialogDescription>
              {tag.item_count > 0
                ? `Etiket ${tag.item_count} kayıttan kaldırılacak. Kayıtların kendisi silinmez.`
                : "Bu etiket hiçbir kayıtta kullanılmıyor."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Vazgeç</DialogClose>
            <Button variant="destructive" onClick={onDelete} disabled={deleting}>
              {deleting ? "Siliniyor…" : "Sil"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

/** Satır içi yeniden adlandırma formu; her açılışta yeniden mount edilir (eski hata kalmaz) */
function RenameForm({ tag, onDone }: { tag: TagRowData; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const res = await settle(renameTagAction(prev, fd));
    if (res?.ok) {
      toast.success("Etiket yeniden adlandırıldı");
      onDone();
    }
    return res;
  }, undefined);

  return (
    <form action={formAction} className="flex flex-1 flex-wrap items-center gap-2">
      <input type="hidden" name="tag_id" value={tag.tag_id} />
      <Input
        name="name"
        defaultValue={tag.name}
        maxLength={50}
        required
        autoFocus
        aria-label="Yeni etiket adı"
        className="h-8 max-w-xs"
        onKeyDown={(e) => {
          if (e.key === "Escape") onDone();
        }}
      />
      <Button type="submit" size="sm" disabled={pending}>
        <Check /> Kaydet
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onDone}>
        <X /> Vazgeç
      </Button>
      {state?.error && <span className="w-full text-sm text-destructive">{state.error}</span>}
    </form>
  );
}
