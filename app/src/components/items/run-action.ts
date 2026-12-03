"use client";

import { toast } from "sonner";
import type { ActionState } from "@/lib/types";

/** Form dışı action'lar (sil, taşı, işaretle) için: hata/başarı bildirimi */
export async function runAction(promise: Promise<ActionState>, success?: string): Promise<boolean> {
  try {
    const res = await promise;
    if (res?.error) {
      toast.error(res.error);
      return false;
    }
    if (success) toast.success(success);
    return true;
  } catch (e) {
    // redirect() Next.js tarafından yakalanır; buraya sadece gerçek hatalar düşer
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) {
      throw e;
    }
    toast.error("Beklenmeyen bir hata oluştu");
    return false;
  }
}
