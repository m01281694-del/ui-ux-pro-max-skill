'use client'

import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)
  // Mobile address-bar show/hide must not re-layout pinned scenes.
  ScrollTrigger.config({ ignoreMobileResize: true })
  gsap.defaults({ ease: 'power3.out', duration: 0.9 })
}

export { gsap, ScrollTrigger, SplitText, useGSAP }

export const EASE = {
  expo: 'expo.out',
  inOut: 'power4.inOut',
  soft: 'power2.out',
} as const
