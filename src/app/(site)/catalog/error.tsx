"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";

export default function CatalogError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <h1 className="text-page">Каталог</h1>
      <StateMessage
        tone="error"
        icon={TriangleAlert}
        title="Каталог не загрузился"
        text="Поиск и фильтры сохранены в адресе страницы. Повторите попытку."
        action={
          <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
            Повторить
          </Button>
        }
      />
    </>
  );
}
