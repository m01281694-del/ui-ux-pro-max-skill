import type { SVGProps } from 'react'

/** Simple outline glyph for the Instagram link (Lucide no longer ships brand icons). */
export function InstagramGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** AZZO wordmark: serif name + the tricolour bar of the logo. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex flex-col items-start leading-none ${className}`}>
      <span className="font-display text-[1.65rem] font-semibold tracking-[0.04em]">AZZO</span>{' '}
      <span className="mt-1 flex w-full items-center gap-1.5">
        <span className="tricolor h-[3px] w-6 rounded-full" />
        <span className="text-[0.56rem] font-bold uppercase tracking-[0.38em] text-muted">Pizzeria</span>
      </span>
    </span>
  )
}
