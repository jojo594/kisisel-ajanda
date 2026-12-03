"use client";

import { useActionState, useEffect, useRef, startTransition, type FormEvent } from "react";
import { toast } from "sonner";
import type { ActionState } from "@/lib/types";

type Options = {
  /** Başarılıysa gösterilecek bildirim */
  success?: string;
  onSuccess?: (form: HTMLFormElement | null) => void;
  /** Başarılı kayıttan sonra formu temizle (ekleme formları için) */
  resetOnSuccess?: boolean;
};

/**
 * useActionState + onSubmit sarmalayıcısı.
 * Form, <form action> yerine onSubmit ile gönderilir; böylece React hata durumunda
 * formu sıfırlamaz (kullanıcının yazdıkları kaybolmaz). Sonuç toast ile bildirilir.
 */
export function useFormAction(
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>,
  { success, onSuccess, resetOnSuccess }: Options = {},
) {
  const [state, dispatch, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const cbRef = useRef(onSuccess);

  useEffect(() => {
    cbRef.current = onSuccess;
  });

  useEffect(() => {
    if (!state) return;
    if (state.error) toast.error(state.error);
    else if (state.ok) {
      if (success) toast.success(success);
      if (resetOnSuccess) formRef.current?.reset();
      cbRef.current?.(formRef.current);
    }
  }, [state, success, resetOnSuccess]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  }

  return { state, pending, onSubmit, formRef };
}
