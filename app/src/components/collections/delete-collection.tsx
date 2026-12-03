"use client";

import { Trash2 } from "lucide-react";
import { deleteCollectionAction } from "@/actions/collections";
import { Button } from "@/components/ui/button";
import { runAction } from "@/components/items/run-action";
import { ConfirmDialog } from "./confirm-dialog";

export function DeleteCollection({ collectionId, name, itemCount }: { collectionId: number; name: string; itemCount: number }) {
  return (
    <ConfirmDialog
      trigger={<Button variant="destructive" />}
      triggerLabel={
        <>
          <Trash2 /> Koleksiyonu sil
        </>
      }
      title={`“${name}” silinsin mi?`}
      description={`Koleksiyondaki ${itemCount} kayıt, tüm özel alanlar, değerler, alt adımlar ve paylaşımlar kalıcı olarak silinir. Bu işlem geri alınamaz.`}
      confirmLabel="Kalıcı olarak sil"
      confirmText={name}
      onConfirm={() => runAction(deleteCollectionAction(collectionId), "Koleksiyon silindi")}
    />
  );
}
