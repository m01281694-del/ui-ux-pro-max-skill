import Link from "next/link";

/** Monogramme DZ : contour métal, diagonale orange (signature). */
export function LogoMark({ className = "logo__mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
      <path d="M8 4h26l10 10v30H14L4 34V8a4 4 0 0 1 4-4z" stroke="currentColor" strokeOpacity=".28" strokeWidth="1.5" />
      <path d="M12 15h8.5a9 9 0 0 1 0 18H12z" stroke="currentColor" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M24 15h12L26 33h12" stroke="#FF6A00" strokeWidth="3.2" strokeLinecap="square" strokeLinejoin="miter" />
    </svg>
  );
}

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" className="logo" aria-label="DZ AUTO — accueil" onClick={onClick}>
      <LogoMark />
      <span className="logo__word" aria-hidden="true">
        <span>DZ</span>
        <span>AUTO</span>
      </span>
    </Link>
  );
}
