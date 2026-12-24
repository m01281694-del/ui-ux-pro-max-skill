import { useEffect, useRef } from 'react'
import { CallBar } from './components/CallBar'
import { Fil } from './components/Fil'
import { Footer } from './components/Footer'
import { GallerySection } from './components/GallerySection'
import { Header } from './components/Header'
import { HeroSection } from './components/HeroSection'
import { LocationSection } from './components/LocationSection'
import { MenuSection } from './components/MenuSection'
import { OffersSection } from './components/OffersSection'
import { ReviewsSection } from './components/ReviewsSection'
import { SignatureSection } from './components/SignatureSection'
import { StorySection } from './components/StorySection'
import { gsap, prefersReduced, scrollToId, ScrollTrigger, useGSAP, useReducedMotion, useSmoothScroll } from './lib/motion'

export function App() {
  const root = useRef<HTMLDivElement>(null)
  useSmoothScroll(useReducedMotion())

  useGSAP(
    () => {
      if (prefersReduced()) return
      gsap.set('[data-reveal]', { y: 44 })
      ScrollTrigger.batch('[data-reveal]', {
        start: 'top 88%',
        once: true,
        onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1, stagger: 0.09, ease: 'power3.out', clearProps: 'transform' }),
      })
    },
    { scope: root },
  )

  useEffect(() => {
    let alive = true
    void document.fonts.ready.then(() => {
      if (!alive) return
      ScrollTrigger.refresh()
      const id = location.hash.slice(1)
      if (id) scrollToId(id, true)
    })
    return () => {
      alive = false
    }
  }, [])

  return (
    <div ref={root}>
      <a href="#carte" className="btn btn-dore fixed top-3 left-3 z-[60] -translate-y-24 focus:translate-y-0">
        Aller à la carte
      </a>
      <Header />
      <main>
        <HeroSection />
        <StorySection />
        <Fil />
        <MenuSection />
        <OffersSection />
        <Fil />
        <SignatureSection />
        <Fil />
        <GallerySection />
        <ReviewsSection />
        <Fil />
        <LocationSection />
      </main>
      <Fil />
      <Footer />
      <CallBar />
    </div>
  )
}
