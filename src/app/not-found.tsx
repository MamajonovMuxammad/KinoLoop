import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { ButtonLink } from "@/ui/button";
import { SiteShell } from "@/ui/site-shell";
import { StateMessage } from "@/ui/state-message";

export const metadata: Metadata = { title: "Страница не найдена" };

export default function NotFound() {
  return (
    <SiteShell>
      <StateMessage
        heading="h1"
        icon={SearchX}
        title="Такой страницы нет"
        text="Возможно, в адресе опечатка или страницу убрали. Поищите нужный фильм в каталоге."
        action={
          <ButtonLink href="/catalog" variant="primary">
            Открыть каталог
          </ButtonLink>
        }
      />
    </SiteShell>
  );
}
