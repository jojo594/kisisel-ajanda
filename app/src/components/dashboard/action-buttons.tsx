"use client";

import { useTransition } from "react";
import { Check, Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { completeItemAction, markReminderSeenAction } from "@/actions/dashboard";
import { settle } from "@/components/items/run-action";
import { Button } from "@/components/ui/button";

export function CompleteButton({ itemId, title }: { itemId: number; title: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      aria-label={`"${title}" kaydını tamamla`}
      onClick={() =>
        start(async () => {
          const res = await settle(completeItemAction(itemId));
          if (res?.error) toast.error(res.error);
          else toast.success(`"${title}" tamamlandı`);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <Check />}
      Tamamla
    </Button>
  );
}

export function ReminderSeenButton({ itemId, reminderNo }: { itemId: number; reminderNo: number }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await settle(markReminderSeenAction(itemId, reminderNo));
          if (res?.error) toast.error(res.error);
          else toast.success("Hatırlatıcı kapatıldı");
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <Eye />}
      Gördüm
    </Button>
  );
}
