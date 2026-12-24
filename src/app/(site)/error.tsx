"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";

export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StateMessage
      heading="h1"
      tone="error"
      icon={TriangleAlert}
      title="Страница не загрузилась"
      text="Сервер не смог её собрать. Повторите попытку, обычно этого достаточно."
      action={
        <>
          <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
            Повторить
          </Button>
          <ButtonLink href="/">На главную</ButtonLink>
        </>
      }
    />
  );
}
