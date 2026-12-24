"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";
import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ru">
      <body className="px-gutter font-sans">
        <title>Ошибка | KinoLoop</title>
        <StateMessage
          heading="h1"
          tone="error"
          icon={TriangleAlert}
          title="Сайт не загрузился"
          text="Повторите попытку. Если не поможет, зайдите через несколько минут."
          action={
            <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
              Повторить
            </Button>
          }
        />
      </body>
    </html>
  );
}
