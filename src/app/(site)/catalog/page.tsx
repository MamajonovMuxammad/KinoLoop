import type { Metadata } from "next";
import { LayoutGrid } from "lucide-react";
import { ButtonLink } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";

export const metadata: Metadata = { title: "Каталог" };

export default function CatalogPage() {
  return (
    <>
      <h1 className="text-page">Каталог</h1>
      <StateMessage
        icon={LayoutGrid}
        title="Каталог скоро наполнится"
        text="Здесь появятся фильмы и сериалы с поиском и фильтрами."
        action={<ButtonLink href="/">На главную</ButtonLink>}
      />
    </>
  );
}
