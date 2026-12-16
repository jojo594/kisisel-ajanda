"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import {
  addFieldAction,
  addSelectOptionAction,
  deleteFieldAction,
  moveFieldAction,
  setFieldRequiredAction,
  updateFieldAction,
} from "@/actions/collections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
import { FIELD_TYPE_LABELS, type FieldType } from "@/lib/types";
import { NativeSelect } from "@/components/items/native-select";
import { runAction } from "@/components/items/run-action";
import { useFormAction } from "@/components/items/use-form-action";
import { ConfirmDialog } from "./confirm-dialog";
import type { FieldDef } from "./data";

/** Koleksiyon ayarları → özel alanların listesi, ekleme, düzenleme, sıralama, silme */
export function FieldsManager({ collectionId, fields }: { collectionId: number; fields: FieldDef[] }) {
  return (
    <div className="flex flex-col gap-6">
      {fields.length === 0 ? (
        <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          Henüz özel alan yok. Aşağıdan ilk alanını ekle.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {fields.map((f, i) => (
            <FieldRow key={f.field_id} field={f} isFirst={i === 0} isLast={i === fields.length - 1} />
          ))}
        </ul>
      )}
      <AddFieldForm collectionId={collectionId} />
    </div>
  );
}

function FieldRow({ field, isFirst, isLast }: { field: FieldDef; isFirst: boolean; isLast: boolean }) {
  const [pending, startTransition] = useTransition();
  const run = (p: () => Promise<boolean>) => startTransition(async () => void (await p()));

  return (
    <li className="flex flex-col gap-3 p-3 sm:flex-row sm:items-start">
      <div className="flex shrink-0 flex-col">
        <Button
          variant="ghost"
          size="icon-xs"
          title="Yukarı taşı"
          disabled={isFirst || pending}
          onClick={() => run(() => runAction(moveFieldAction(field.field_id, "up")))}
        >
          <ArrowUp />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          title="Aşağı taşı"
          disabled={isLast || pending}
          onClick={() => run(() => runAction(moveFieldAction(field.field_id, "down")))}
        >
          <ArrowDown />
        </Button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{field.name}</span>
          <Badge variant="secondary">{FIELD_TYPE_LABELS[field.field_type]}</Badge>
          <span className="text-xs text-muted-foreground">sıra {field.position + 1}</span>
        </div>
        {field.field_type === "select" && <SelectOptions field={field} />}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Switch
            checked={field.is_required}
            disabled={pending}
            onCheckedChange={(checked) =>
              run(() =>
                runAction(
                  setFieldRequiredAction(field.field_id, field.name, checked),
                  checked ? `“${field.name}” artık zorunlu` : `“${field.name}” artık isteğe bağlı`,
                ),
              )
            }
          />
          Zorunlu
        </label>
        <EditFieldDialog field={field} />
        <ConfirmDialog
          trigger={<Button variant="ghost" size="icon-sm" title="Alanı sil" />}
          triggerLabel={<Trash2 className="text-destructive" />}
          title={`“${field.name}” alanı silinsin mi?`}
          description="Bu alan, koleksiyondaki tüm kayıtlardaki değerleriyle birlikte kalıcı olarak silinir."
          confirmLabel="Alanı sil"
          onConfirm={() => runAction(deleteFieldAction(field.field_id), "Alan silindi")}
        />
      </div>
    </li>
  );
}

function SelectOptions({ field }: { field: FieldDef }) {
  const { pending, onSubmit, formRef } = useFormAction(addSelectOptionAction.bind(null, field.field_id), {
    success: "Seçenek eklendi",
    resetOnSuccess: true,
  });
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {field.options.map((o) => (
        <Badge key={o.option_no} variant="outline" className="font-normal">
          {o.label}
        </Badge>
      ))}
      <form ref={formRef} onSubmit={onSubmit} className="flex items-center gap-1">
        <Input name="label" placeholder="Yeni seçenek" className="h-6 w-32 text-xs md:text-xs" maxLength={100} required />
        <Button type="submit" size="icon-xs" variant="outline" disabled={pending} title="Seçenek ekle">
          <Plus />
        </Button>
      </form>
    </div>
  );
}

function EditFieldDialog({ field }: { field: FieldDef }) {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false); // bu açılışta gönderildi mi (eski hata görünmesin)
  const { state, pending, onSubmit, formRef } = useFormAction(updateFieldAction.bind(null, field.field_id), {
    success: "Alan güncellendi",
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
      <DialogTrigger render={<Button variant="ghost" size="icon-sm" title="Düzenle" />}>
        <Pencil />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Alanı düzenle</DialogTitle>
          <DialogDescription>
            Tip ({FIELD_TYPE_LABELS[field.field_type]}) değiştirilemez; mevcut değerler yeni tiple uyuşmayabilir.
          </DialogDescription>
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
            <Label htmlFor={`fname-${field.field_id}`}>Alan adı</Label>
            <Input id={`fname-${field.field_id}`} name="name" defaultValue={field.name} required maxLength={100} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_required" defaultChecked={field.is_required} className="size-4 accent-primary" />
            Zorunlu alan
          </label>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Vazgeç</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Kaydediliyor…" : "Kaydet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddFieldForm({ collectionId }: { collectionId: number }) {
  const [type, setType] = useState<FieldType>("text");
  const { state, pending, onSubmit, formRef } = useFormAction(addFieldAction.bind(null, collectionId), {
    success: "Alan eklendi",
    resetOnSuccess: true,
    onSuccess: () => setType("text"),
  });

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-4 rounded-lg bg-muted/40 p-4">
      <div className="text-sm font-medium">Yeni alan ekle</div>
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <div className="grid gap-1.5">
          <Label htmlFor="field-name">Alan adı</Label>
          <Input id="field-name" name="name" required maxLength={100} placeholder="ör. Mesafe (km)" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="field-type">Tip</Label>
          <NativeSelect
            id="field-type"
            name="field_type"
            value={type}
            onChange={(e) => setType(e.target.value as FieldType)}
          >
            {(Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map((t) => (
              <option key={t} value={t}>
                {FIELD_TYPE_LABELS[t]}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      {type === "select" && (
        <div className="grid gap-1.5">
          <Label htmlFor="field-options">Seçenekler</Label>
          <Textarea
            id="field-options"
            name="options"
            rows={3}
            required
            placeholder={"Her satıra bir seçenek\nKolay\nOrta\nZor"}
          />
        </div>
      )}
      <div className="flex items-center justify-between gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_required" className="size-4 accent-primary" />
          Zorunlu alan
        </label>
        <Button type="submit" disabled={pending}>
          <Plus /> {pending ? "Ekleniyor…" : "Alanı ekle"}
        </Button>
      </div>
    </form>
  );
}
