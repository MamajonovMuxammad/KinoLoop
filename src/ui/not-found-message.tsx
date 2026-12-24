import { SearchX } from "lucide-react";
import { ButtonLink } from "./button";
import { StateMessage } from "./state-message";

export function NotFoundMessage() {
  return (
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
  );
}
