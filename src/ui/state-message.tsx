import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Пустой экран или ошибка: что произошло и что сделать. */
export function StateMessage({
  icon: Icon,
  title,
  text,
  action,
  tone = "neutral",
  heading: Heading = "h2",
}: {
  icon: LucideIcon;
  title: string;
  text: ReactNode;
  action?: ReactNode;
  tone?: "neutral" | "error";
  heading?: "h1" | "h2";
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className="flex min-h-[52dvh] max-w-md flex-col items-start justify-center py-12"
    >
      <Icon
        size={34}
        strokeWidth={1.75}
        aria-hidden
        className={`mb-5 ${tone === "error" ? "text-error" : "text-text-2"}`}
      />
      <Heading className="mb-2 text-section">{title}</Heading>
      <p className="text-text-2">{text}</p>
      {action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}
