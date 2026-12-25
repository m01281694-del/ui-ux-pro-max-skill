import type { ReactNode } from 'react'

/** Endless band (CSS only, paused under reduced motion). Content is duplicated once for the loop. */
export function Marquee({ children, className = '', reverse = false }: { children: ReactNode; className?: string; reverse?: boolean }) {
  return (
    <div className={`relative flex overflow-hidden select-none ${className}`}>
      <div
        className="marquee-track flex shrink-0 items-center"
        style={reverse ? { animationDirection: 'reverse' } : undefined}
      >
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  )
}
