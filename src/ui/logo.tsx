export function LogoMark({ className = "size-6.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <path
        d="M14 9V55M14 38C29 38 51 29 49 16C47.5 7 34 8.5 34 21C34 35 41 47 52 55"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-xl font-[650] tracking-[-0.025em]">
      <LogoMark />
      <span translate="no">KinoLoop</span>
    </span>
  );
}
