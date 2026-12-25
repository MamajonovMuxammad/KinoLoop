"use client";

import { Check, type LucideIcon } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import { IconButton } from "./icon-button";

/** Спрашиваем сам документ: об открытом и закрытом меню React узнаёт чуть позже браузера. */
export const hasOpenMenu = () => document.querySelector(":popover-open") !== null;

/** Кнопка и панель над ней. Закрытие по Escape, нажатию мимо и возврат фокуса делает сам браузер. */
export function Menu({
  icon,
  label,
  hint,
  className,
  onOpenChange,
  children,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  className?: string;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  return (
    <>
      <IconButton icon={icon} label={label} hint={hint} className={className} popoverTarget={id} />
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        onToggle={(event) => {
          const open = event.newState === "open";
          onOpenChange(open);
          // Сразу к выбранному: стрелки меняют его, а длинный список уже прокручен.
          if (open) panel.current?.querySelector<HTMLElement>("input:checked, [aria-current]")?.focus();
        }}
        className="player-menu"
      >
        {children}
      </div>
    </>
  );
}

export type Choice<T> = { value: T; label: string };

export function Choices<T extends string | number | null>({
  title,
  options,
  value,
  onChange,
  className = "",
}: {
  title: string;
  options: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={`not-first:mt-3 ${className}`}>
      <legend className="px-3 pt-1 pb-1.5 text-caption text-text-2">{title}</legend>
      {options.map((option) => (
        <label
          key={String(option.value)}
          className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-frame px-3 transition-colors duration-200 hover:bg-surface-2 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-text"
        >
          <input type="radio" name={name} className="sr-only" checked={option.value === value} onChange={() => onChange(option.value)} />
          {option.label}
          {option.value === value && <Check size={18} strokeWidth={2} aria-hidden className="text-accent" />}
        </label>
      ))}
    </fieldset>
  );
}
