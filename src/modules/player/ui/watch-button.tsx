"use client";

import { Play } from "lucide-react";
import { ButtonLink } from "@/ui/button";
import { nextStep } from "../progress";
import { useProgress } from "./progress-store";

/** Главная кнопка страницы фильма. Место просмотра знает только браузер, поэтому до загрузки скриптов написано «Смотреть». */
export function WatchButton({ slug, titleId, episodes }: { slug: string; titleId: number; episodes: string[] }) {
  const { label, episode } = nextStep(useProgress()[titleId], episodes);
  return (
    <ButtonLink variant="primary" icon={Play} href={`/watch/${slug}${episode ? `/${episode}` : ""}`}>
      {label}
    </ButtonLink>
  );
}
