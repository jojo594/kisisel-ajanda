"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/lib/types";
import { useFormAction } from "@/components/items/use-form-action";

export const COLLECTION_COLORS = [
  { value: "#3B82F6", name: "Mavi" },
  { value: "#22C55E", name: "Yeşil" },
  { value: "#8B5CF6", name: "Mor" },
  { value: "#F59E0B", name: "Turuncu" },
  { value: "#EF4444", name: "Kırmızı" },
  { value: "#EC4899", name: "Pembe" },
  { value: "#14B8A6", name: "Turkuaz" },
  { value: "#64748B", name: "Gri" },
];

type Props = {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  defaults?: { name: string; description: string | null; color: string };
  submitLabel: string;
  successMessage?: string;
};

export function CollectionForm({ action, defaults, submitLabel, successMessage }: Props) {
  const { state, pending, onSubmit, formRef } = useFormAction(action, { success: successMessage });
  const initialColor = defaults?.color?.toUpperCase() ?? COLLECTION_COLORS[0].value;
  const [color, setColor] = useState(initialColor);
  const colors = COLLECTION_COLORS.some((c) => c.value === initialColor)
    ? COLLECTION_COLORS
    : [{ value: initialColor, name: "Mevcut" }, ...COLLECTION_COLORS];

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-5">
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="name">Ad</Label>
        <Input
          id="name"
          name="name"
          required
          maxLength={100}
          defaultValue={defaults?.name}
          placeholder="ör. Okul, Spor, Kitaplar"
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="description">Açıklama</Label>
        <Textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={defaults?.description ?? ""}
          placeholder="Bu koleksiyonda neleri takip edeceksin? (isteğe bağlı)"
        />
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Renk</legend>
        <input type="hidden" name="color" value={color} />
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.name}
              aria-label={c.name}
              aria-pressed={color === c.value}
              onClick={() => setColor(c.value)}
              className={cn(
                "flex size-8 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition",
                color === c.value ? "ring-2 ring-foreground" : "hover:scale-110",
              )}
              style={{ backgroundColor: c.value }}
            >
              {color === c.value && <Check className="size-4 text-white" />}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Kaydediliyor…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
