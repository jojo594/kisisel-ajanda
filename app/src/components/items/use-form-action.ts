"use client";

import { useActionState, useEffect, useRef, startTransition, type FormEvent } from "react";
import { toast } from "sonner";
import type { ActionState } from "@/lib/types";
import { settle } from "./run-action";

type Options = {
  /** Başarılıysa gösterilecek bildirim */
  success?: string;
  onSuccess?: (form: HTMLFormElement | null) => void;
  onError?: () => void;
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
  { success, onSuccess, onError, resetOnSuccess }: Options = {},
) {
  const [state, dispatch, pending] = useActionState(
    (prev: ActionState, fd: FormData) => settle(action(prev, fd)),
    undefined,
  );
  // Yanıt gelmeden ikinci kez gönderilmesin (pending ekrana yansımadan gelen ikinci tıklama dahil)
  const busyRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const cbRef = useRef(onSuccess);
  const errRef = useRef(onError);

  useEffect(() => {
    cbRef.current = onSuccess;
    errRef.current = onError;
  });

  useEffect(() => {
    if (!pending) busyRef.current = false;
  }, [pending]);

  useEffect(() => {
    if (!state) return;
    if (state.error) {
      toast.error(state.error);
      errRef.current?.();
    } else if (state.ok) {
      if (success) toast.success(success);
      if (resetOnSuccess) formRef.current?.reset();
      cbRef.current?.(formRef.current);
    }
  }, [state, success, resetOnSuccess]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  }

  return { state, pending, onSubmit, formRef };
}
