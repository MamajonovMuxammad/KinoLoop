import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { ButtonLink } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";

export const metadata: Metadata = { title: "Избранное" };

export default function FavoritesPage() {
  return (
    <>
      <h1 className="text-page">Избранное</h1>
      <StateMessage
        icon={Bookmark}
        title="Войдите, чтобы сохранять фильмы"
        text="Избранное хранится в аккаунте и открывается на любом устройстве."
        action={
          <ButtonLink href="/login" variant="primary">
            Войти
          </ButtonLink>
        }
      />
    </>
  );
}
