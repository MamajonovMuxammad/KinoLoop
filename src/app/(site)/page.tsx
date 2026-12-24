import { Clapperboard } from "lucide-react";
import { ButtonLink } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";

export default function HomePage() {
  return (
    <StateMessage
      heading="h1"
      icon={Clapperboard}
      title="Здесь будет главная"
      text="Сначала наполним каталог, затем появятся подборки и «Продолжить просмотр»."
      action={
        <ButtonLink href="/catalog" variant="primary">
          Открыть каталог
        </ButtonLink>
      }
    />
  );
}
