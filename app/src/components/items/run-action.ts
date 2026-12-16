"use client";

import { toast } from "sonner";
import type { ActionState } from "@/lib/types";

/** redirect() gibi Next.js'in kendi sinyalleri; yakalanırsa mutlaka yeniden fırlatılmalı */
function isNextSignal(e: unknown): boolean {
  return !!e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_");
}

/**
 * Server action sonucunu bekler. Sunucuya ulaşılamazsa (bağlantı koptu vb.) hata sayfası
 * açılmasın, kullanıcının yazdıkları ekranda kalsın diye hatayı ActionState'e çevirir.
 */
export async function settle(promise: Promise<ActionState>): Promise<ActionState> {
  try {
    return await promise;
  } catch (e) {
    if (isNextSignal(e)) throw e;
    return { error: "İşlem tamamlanamadı. Bağlantını kontrol edip tekrar dene." };
  }
}

/** Form dışı action'lar (sil, taşı, işaretle) için: hata/başarı bildirimi */
export async function runAction(promise: Promise<ActionState>, success?: string): Promise<boolean> {
  let res: ActionState;
  try {
    res = await settle(promise);
  } catch (e) {
    // Action başarılı olup başka sayfaya yönlendirdi (ör. silme): bildirimi yönlendirmeden önce göster
    if (success) toast.success(success);
    throw e;
  }
  if (res?.error) {
    toast.error(res.error);
    return false;
  }
  if (success) toast.success(success);
  return true;
}
