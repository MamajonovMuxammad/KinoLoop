import type { Metadata } from "next";
import { History } from "lucide-react";
import { ButtonLink } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";

export const metadata: Metadata = { title: "История" };

export default function HistoryPage() {
  return (
    <>
      <h1 className="text-page">История</h1>
      <StateMessage
        icon={History}
        title="Вы ещё ничего не смотрели"
        text="Начните фильм или серию и сможете продолжить с того же места."
        action={
          <ButtonLink href="/catalog" variant="primary">
            Открыть каталог
          </ButtonLink>
        }
      />
    </>
  );
}
