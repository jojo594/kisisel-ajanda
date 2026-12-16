"use client";

import { useOptimistic, useState, useTransition } from "react";
import { BellPlus, CheckCircle2, Plus, Trash2, X } from "lucide-react";
import {
  addChecklistLineAction,
  addReminderAction,
  completeItemAction,
  deleteChecklistLineAction,
  deleteItemAction,
  deleteReminderAction,
  setChecklistLineAction,
  setFieldValuesAction,
  setItemTagsAction,
  updateItemAction,
} from "@/actions/items";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/collections/confirm-dialog";
import type { ChecklistLine, FieldDef, FieldValue, ItemDetail, ItemTag, Reminder } from "@/components/collections/data";
import { DATETIME_LIMITS, formatDateTime, toDateTimeLocal } from "@/lib/format";
import { PRIORITY_LABELS, STATUS_LABELS, STATUS_ORDER, type ItemStatus, type Priority } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FieldInput } from "./fields";
import { NativeSelect } from "./native-select";
import { runAction } from "./run-action";
import { useFormAction } from "./use-form-action";

// ---------------------------------------------------------------------
// Temel bilgiler: başlık, açıklama, durum, öncelik, bitiş (sp_update_item)
// ---------------------------------------------------------------------
export function ItemEditForm({ item, canWrite }: { item: ItemDetail; canWrite: boolean }) {
  const [dirty, setDirty] = useState(false);
  const { pending, onSubmit } = useFormAction(updateItemAction.bind(null, item.item_id), {
    success: "Kayıt güncellendi",
    onError: () => setDirty(true),
  });

  // Kayıt başka yoldan değişince (alt adım trigger'ı, "Tamamla") form yeni değerlerle kurulur.
  // Kaydedilmemiş yazı varsa form yerinde kalır, sadece durum güncellenir.
  const version = `${item.status}-${new Date(item.updated_at).getTime()}`;
  const [formKey, setFormKey] = useState(version);
  if (!dirty && formKey !== version) setFormKey(version);

  const [status, setStatus] = useState(item.status);
  const [serverStatus, setServerStatus] = useState(item.status);
  if (serverStatus !== item.status) {
    setServerStatus(item.status);
    setStatus(item.status);
  }

  return (
    <form
      key={formKey}
      onChange={() => setDirty(true)}
      onSubmit={(e) => {
        setDirty(false);
        onSubmit(e);
      }}
      className="flex flex-col gap-4"
    >
      <fieldset disabled={!canWrite} className="contents">
        <div className="grid gap-1.5">
          <Label htmlFor="title">Başlık</Label>
          <Input id="title" name="title" defaultValue={item.title} required maxLength={200} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="description">Açıklama</Label>
          <Textarea id="description" name="description" rows={4} defaultValue={item.description ?? ""} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor="status">Durum</Label>
            <NativeSelect
              id="status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ItemStatus)}
            >
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="priority">Öncelik</Label>
            <NativeSelect id="priority" name="priority" defaultValue={item.priority}>
              {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="due_at">Bitiş zamanı</Label>
            <Input id="due_at" name="due_at" type="datetime-local" {...DATETIME_LIMITS} defaultValue={toDateTimeLocal(item.due_at)} />
          </div>
        </div>
      </fieldset>
      {canWrite && (
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Kaydediliyor…" : "Kaydet"}
          </Button>
        </div>
      )}
    </form>
  );
}

// ---------------------------------------------------------------------
// Özel alan değerleri (sp_set_field_value; boş = temizle)
// ---------------------------------------------------------------------
export function FieldValuesForm({
  itemId,
  fields,
  values,
  canWrite,
}: {
  itemId: number;
  fields: FieldDef[];
  values: Record<number, FieldValue>;
  canWrite: boolean;
}) {
  const { pending, onSubmit } = useFormAction(setFieldValuesAction.bind(null, itemId), {
    success: "Alanlar kaydedildi",
  });
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <FieldInput key={f.field_id} field={f} value={values[f.field_id]} disabled={!canWrite} />
        ))}
      </div>
      {canWrite && (
        <div>
          <Button type="submit" variant="outline" disabled={pending}>
            {pending ? "Kaydediliyor…" : "Alanları kaydet"}
          </Button>
        </div>
      )}
    </form>
  );
}

// ---------------------------------------------------------------------
// Alt adımlar (zayıf varlık). İşaretleme trigger'ı kaydın durumunu değiştirebilir.
// ---------------------------------------------------------------------
export function ChecklistEditor({
  itemId,
  lines,
  canWrite,
}: {
  itemId: number;
  lines: ChecklistLine[];
  canWrite: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(lines, (state, change: { line_no: number; is_done: boolean }) =>
    state.map((l) => (l.line_no === change.line_no ? { ...l, is_done: change.is_done } : l)),
  );
  const { formRef: addRef, onSubmit: addSubmit, pending: addPending } = useFormAction(addChecklistLineAction.bind(null, itemId), { resetOnSuccess: true });
  const done = shown.filter((l) => l.is_done).length;

  function toggle(line: ChecklistLine, isDone: boolean) {
    startTransition(async () => {
      setShown({ line_no: line.line_no, is_done: isDone });
      const allDone = isDone && shown.every((l) => l.line_no === line.line_no || l.is_done);
      await runAction(
        setChecklistLineAction(itemId, line.line_no, isDone),
        allDone ? "Tüm adımlar tamam — kayıt otomatik olarak tamamlandı" : undefined,
      );
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {shown.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span
              className={cn("block h-full rounded-full transition-all", done === shown.length ? "bg-emerald-400" : "bg-primary")}
              style={{ width: `${(done / shown.length) * 100}%` }}
            />
          </span>
          <span className="tabular-nums">
            {done}/{shown.length}
          </span>
        </div>
      )}
      {shown.length === 0 && <p className="text-sm text-muted-foreground">Alt adım yok.</p>}
      <ul className="flex flex-col gap-1">
        {shown.map((l) => (
          <li key={l.line_no} className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-muted/50">
            <Checkbox
              checked={l.is_done}
              disabled={!canWrite}
              onCheckedChange={(c) => toggle(l, c)}
              aria-label={l.content}
            />
            <span className={cn("min-w-0 flex-1 text-sm wrap-anywhere", l.is_done && "text-muted-foreground line-through")}>{l.content}</span>
            {canWrite && (
              <Button
                variant="ghost"
                size="icon-xs"
                title="Adımı sil"
                className="opacity-60 hover:opacity-100 focus-visible:opacity-100"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await runAction(deleteChecklistLineAction(itemId, l.line_no), "Adım silindi");
                  })
                }
              >
                <X />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {canWrite && (
        <form ref={addRef} onSubmit={addSubmit} className="flex gap-2">
          <Input name="content" placeholder="Yeni adım ekle…" maxLength={300} required />
          <Button type="submit" variant="outline" size="icon" disabled={addPending} title="Ekle">
            <Plus />
          </Button>
        </form>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// Etiketler (sp_set_item_tags — sadece kullanıcının kendi etiketleri değişir)
// ---------------------------------------------------------------------
export function TagsEditor({ itemId, tags, canWrite }: { itemId: number; tags: ItemTag[]; canWrite: boolean }) {
  const mine = tags.filter((t) => t.is_mine);
  const others = tags.filter((t) => !t.is_mine);
  const { pending, onSubmit } = useFormAction(setItemTagsAction.bind(null, itemId), {
    success: "Etiketler güncellendi",
  });
  return (
    <div className="flex flex-col gap-3">
      {tags.length === 0 && <p className="text-sm text-muted-foreground">Etiket yok.</p>}
      {mine.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {mine.map((t) => (
            <Badge key={t.tag_id} variant="outline" className="max-w-full font-normal">
              <span className="truncate">#{t.name}</span>
            </Badge>
          ))}
        </div>
      )}
      {others.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          {others.map((t) => (
            <Badge key={t.tag_id} variant="secondary" className="max-w-full font-normal" title={`${t.owner_name} ekledi`}>
              <span className="truncate">#{t.name}</span>
            </Badge>
          ))}
          <span className="text-xs text-muted-foreground">(diğer kullanıcıların)</span>
        </div>
      )}
      {canWrite && (
        <form key={mine.map((t) => t.name).join(",")} onSubmit={onSubmit} className="flex gap-2">
          <Input
            name="tags"
            defaultValue={mine.map((t) => t.name).join(", ")}
            placeholder="virgülle ayır: acil, final"
            aria-label="Etiketler"
          />
          <Button type="submit" variant="outline" disabled={pending}>
            Kaydet
          </Button>
        </form>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// Hatırlatıcılar (zayıf varlık)
// ---------------------------------------------------------------------
export function RemindersEditor({
  itemId,
  reminders,
  canWrite,
}: {
  itemId: number;
  reminders: Reminder[];
  canWrite: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const { formRef: addRef, onSubmit: addSubmit, pending: addPending } = useFormAction(addReminderAction.bind(null, itemId), {
    success: "Hatırlatıcı eklendi",
    resetOnSuccess: true,
  });
  return (
    <div className="flex flex-col gap-3">
      {reminders.length === 0 && <p className="text-sm text-muted-foreground">Hatırlatıcı yok.</p>}
      <ul className="flex flex-col gap-1">
        {reminders.map((r) => {
          const past = new Date(r.remind_at) < new Date();
          return (
            <li key={r.reminder_no} className="flex items-center gap-2 text-sm">
              <BellPlus className={cn("size-4", past ? "text-muted-foreground" : "text-primary")} />
              <span className={cn("flex-1", past && "text-muted-foreground")}>{formatDateTime(r.remind_at)}</span>
              {r.is_sent && <Badge variant="secondary">gösterildi</Badge>}
              {canWrite && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  title="Hatırlatıcıyı sil"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await runAction(deleteReminderAction(itemId, r.reminder_no), "Hatırlatıcı silindi");
                    })
                  }
                >
                  <X />
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {canWrite && (
        <form ref={addRef} onSubmit={addSubmit} className="flex gap-2">
          <Input name="remind_at" type="datetime-local" {...DATETIME_LIMITS} required aria-label="Hatırlatma zamanı" />
          <Button type="submit" variant="outline" size="icon" disabled={addPending} title="Hatırlatıcı ekle">
            <Plus />
          </Button>
        </form>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// Tamamla / Sil
// ---------------------------------------------------------------------
export function ItemActions({ item }: { item: ItemDetail }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      {item.status !== "done" && (
        <Button
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await runAction(completeItemAction(item.item_id), "Kayıt tamamlandı");
            })
          }
        >
          <CheckCircle2 /> Tamamla
        </Button>
      )}
      <ConfirmDialog
        trigger={<Button variant="destructive" />}
        triggerLabel={
          <>
            <Trash2 /> Sil
          </>
        }
        title="Kayıt silinsin mi?"
        description={`“${item.title}” kaydı; alt adımları, alan değerleri ve hatırlatıcılarıyla birlikte kalıcı olarak silinir.`}
        onConfirm={() => runAction(deleteItemAction(item.item_id, item.collection_id), "Kayıt silindi")}
      />
    </div>
  );
}
