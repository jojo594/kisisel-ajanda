"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { createItemAction } from "@/actions/items";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { DATETIME_LIMITS } from "@/lib/format";
import { PRIORITY_LABELS, type Priority } from "@/lib/types";
import type { FieldDef } from "@/components/collections/data";
import { FieldInput } from "./fields";
import { NativeSelect } from "./native-select";
import { useFormAction } from "./use-form-action";

export function CreateItemDialog({
  collectionId,
  collectionName,
  fields,
}: {
  collectionId: number;
  collectionName: string;
  fields: FieldDef[];
}) {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false); // bu açılışta gönderildi mi (eski hata görünmesin)
  const { state, pending, onSubmit, formRef } = useFormAction(createItemAction.bind(null, collectionId), {
    success: "Kayıt eklendi",
    resetOnSuccess: true,
    onSuccess: () => setOpen(false),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setSubmitted(false);
      }}
    >
      <DialogTrigger render={<Button />}>
        <Plus /> Yeni kayıt
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Yeni kayıt</DialogTitle>
          <DialogDescription>{collectionName} koleksiyonuna ekleniyor.</DialogDescription>
        </DialogHeader>
        <form
          ref={formRef}
          onSubmit={(e) => {
            setSubmitted(true);
            onSubmit(e);
          }}
          className="flex flex-col gap-4">
          {submitted && state?.error && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="new-title">
              Başlık<span className="text-destructive">*</span>
            </Label>
            <Input id="new-title" name="title" required maxLength={200} autoFocus />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="new-description">Açıklama</Label>
            <Textarea id="new-description" name="description" rows={2} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="new-priority">Öncelik</Label>
              <NativeSelect id="new-priority" name="priority" defaultValue="medium">
                {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="new-due">Bitiş zamanı</Label>
              <Input id="new-due" name="due_at" type="datetime-local" {...DATETIME_LIMITS} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="new-tags">Etiketler</Label>
            <Input id="new-tags" name="tags" placeholder="virgülle ayır: acil, final" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="new-checklist">Alt adımlar</Label>
            <Textarea id="new-checklist" name="checklist" rows={3} placeholder={"Her satıra bir adım\nKaynakları topla\nTaslağı yaz"} />
          </div>

          {fields.length > 0 && (
            <>
              <Separator />
              <div className="text-sm font-medium">Özel alanlar</div>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map((f) => (
                  <FieldInput key={f.field_id} field={f} />
                ))}
              </div>
            </>
          )}

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Vazgeç</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Ekleniyor…" : "Kaydı ekle"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
