"use client";

import { useOptimistic, useTransition } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { setThemeAction } from "@/actions/profile";
import { settle } from "@/components/items/run-action";
import { THEMES, type ThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";

/** Önizlemeler gerçek tema değişkenleriyle çizilir: data-theme o kutunun renklerini değiştirir */
export function ThemePicker({ current }: { current: ThemeId }) {
  const [selected, setSelected] = useOptimistic(current);
  const [pending, startTransition] = useTransition();

  function choose(theme: ThemeId, label: string) {
    if (theme === selected) return;
    startTransition(async () => {
      setSelected(theme);
      const res = await settle(setThemeAction(theme));
      if (res?.error) toast.error(res.error);
      else toast.success(`Tema değişti: ${label}`);
    });
  }

  return (
    <div role="group" aria-label="Tema" aria-busy={pending} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {THEMES.map((t) => {
        const active = t.id === selected;
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={active}
            disabled={pending}
            onClick={() => choose(t.id, t.label)}
            className={cn(
              "rounded-xl border p-2 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              active && "border-primary ring-1 ring-primary",
            )}
          >
            <span
              data-theme={t.id}
              aria-hidden
              className="flex h-28 gap-2 overflow-hidden rounded-lg p-2 [background:var(--page-bg)]"
            >
              <span className="flex w-1/4 flex-col gap-1.5 rounded-md bg-sidebar p-1.5">
                <span className="h-2 rounded-full bg-accent ring-1 ring-primary/40" />
                <span className="h-1.5 w-3/4 rounded-full bg-secondary" />
                <span className="h-1.5 w-2/3 rounded-full bg-secondary" />
              </span>
              <span className="flex flex-1 flex-col gap-1.5">
                <span className="font-heading text-sm leading-tight font-bold text-(color:--heading)">Aa</span>
                <span className="flex flex-1 flex-col justify-between rounded-md border bg-card p-1.5">
                  <span className="h-1.5 w-3/4 rounded-full bg-foreground/70" />
                  <span className="h-1.5 w-1/2 rounded-full bg-primary" />
                  <span className="h-3.5 w-12 rounded-full bg-linear-to-r from-(--primary-fill) to-(--primary-fill-end)" />
                </span>
              </span>
            </span>
            <span className="mt-2 flex items-center justify-between gap-2 px-1 text-sm font-medium">
              {t.label}
              {active && <Check className="size-4 text-primary" />}
            </span>
            <span className="block px-1 pb-1 text-xs text-muted-foreground">{t.description}</span>
          </button>
        );
      })}
    </div>
  );
}
