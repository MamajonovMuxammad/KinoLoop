import type { Metadata } from "next";
import { CircleUserRound } from "lucide-react";
import { ButtonLink } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";

export const metadata: Metadata = { title: "Вход" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-page">Вход</h1>
      <StateMessage
        icon={CircleUserRound}
        title="Аккаунты ещё не открыты"
        text="Смотреть можно будет и без входа: история сохранится в этом браузере."
        action={<ButtonLink href="/">На главную</ButtonLink>}
      />
    </>
  );
}
