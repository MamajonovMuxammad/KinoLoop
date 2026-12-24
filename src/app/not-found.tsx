import type { Metadata } from "next";
import { NotFoundMessage } from "@/ui/not-found-message";
import { SiteShell } from "@/ui/site-shell";

export const metadata: Metadata = { title: "Страница не найдена" };

export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundMessage />
    </SiteShell>
  );
}
