import Link from "next/link";

/** Monogramme ZD : Z orange (signature) puis D, contour métal. */
export function LogoMark({ className = "logo__mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
      <path d="M8 4h26l10 10v30H14L4 34V8a4 4 0 0 1 4-4z" stroke="currentColor" strokeOpacity=".28" strokeWidth="1.5" />
      <path d="M9 15h11L10 33h11" stroke="#FF6A00" strokeWidth="3.2" strokeLinecap="square" strokeLinejoin="miter" />
      <path d="M24 15h7.5a9 9 0 0 1 0 18H24z" stroke="currentColor" strokeWidth="3.2" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" className="logo" aria-label="ZD AUTO — accueil" onClick={onClick}>
      <LogoMark />
      <span className="logo__word" aria-hidden="true">
        <span>ZD</span>
        <span>AUTO</span>
      </span>
    </Link>
  );
}
