import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export function Select({
  label,
  value,
  onChange,
  raised = false,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Внутри панели: светлее фона панели и во всю ширину. */
  raised?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={`relative inline-flex ${raised ? "w-full" : "max-md:flex-1"}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-12 cursor-pointer appearance-none truncate rounded-full pl-5 transition-colors duration-200 ${raised ? "w-full bg-surface-2 pr-11" : "bg-surface pr-11 hover:bg-surface-2 max-md:w-full max-md:pr-9 max-[359px]:pl-4"}`}
      >
        {children}
      </select>
      <ChevronDown
        size={18}
        strokeWidth={1.75}
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-text-2"
      />
    </span>
  );
}
