import { useRef } from 'react'
import { gsap, prefersReduced, useGSAP } from '../lib/motion'
import { LoopVideo } from './LoopVideo'
import { Photo, webp } from './Photo'

const shots = [
  { src: 'pate', w: 1600, h: 1067, alt: 'Des mains étalent une pâte farinée sur le plan de travail', label: 'La pâte', cls: 'lg:col-span-6 lg:mt-40', ratio: 'aspect-3/2', depth: 6, size: 56 },
  { src: 'four3', w: 1100, h: 1467, alt: 'Une pizza cuit sur la sole, face aux flammes', label: 'La cuisson', cls: 'lg:col-span-5 lg:col-start-8', ratio: 'aspect-3/4', depth: 12, size: 50 },
  { src: 'four2', w: 1600, h: 1066, alt: 'Une pizza sort du four à bois sur une pelle', label: 'Le bon moment', cls: 'lg:col-span-8 lg:col-start-2 lg:mt-10', ratio: 'aspect-3/2', depth: 8, size: 74 },
]

export function StorySection() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (prefersReduced()) return
      const q = gsap.utils.selector(root)
      const video = root.current!.querySelector<HTMLVideoElement>('.story-pizza video')!
      const small = window.innerWidth < 768
      const fire = root.current!.querySelector<HTMLVideoElement>('.story-fire video')!
      let started = false
      let covered = false
      gsap.set(q('.story-fire'), { scale: small ? 0.33 : 0.62, transformOrigin: '50% 50%' })
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: q('.story'),
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.5,
            onUpdate: (t) => {
              // La pizza sort du four au moment où l'on entre dans la flamme.
              if (t.progress > 0.42 && !started) {
                started = true
                video.currentTime = 0
                video.play().catch(() => {})
              } else if (t.progress < 0.3) started = false
              // Une fois la flamme entièrement recouverte, inutile de continuer à la décoder.
              const c = t.progress > 0.66
              if (c !== covered) {
                covered = c
                if (c) fire.pause()
                else if (t.isActive) fire.play().catch(() => {})
              }
            },
          },
        })
        .to(q('.story-fire'), { scale: 4.6, duration: 0.56, ease: 'power2.in' }, 0)
        .to(q('.story-t1'), { yPercent: -160, duration: 0.42, ease: 'power2.in' }, 0.04)
        .to(q('.story-t2'), { yPercent: 160, duration: 0.42, ease: 'power2.in' }, 0.04)
        .to(q('.story-title'), { opacity: 0, duration: 0.14 }, 0.32)
        .fromTo(q('.story-pizza'), { opacity: 0 }, { opacity: 1, duration: 0.14 }, 0.44)
        .fromTo(q('.story-pizza video'), { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'power1.out' }, 0.44)
        .fromTo(q('.story-late'), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.64)
        .to({}, { duration: 0.2 })

      q('.shot').forEach((el) => {
        const depth = Number((el as HTMLElement).dataset.depth) * (small ? 0.5 : 1)
        gsap.fromTo(el.querySelector('img'), { yPercent: -depth }, { yPercent: depth, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })
        gsap.from(el.querySelector('.shot-label'), { yPercent: 110, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 62%' } })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="savoir-faire" aria-labelledby="story-title" className="bg-black">
      <div className="story relative">
        <div className="sticky top-0 h-lvh min-h-[34rem] overflow-hidden bg-black short:min-h-0 motion-reduce:static">
          <div className="story-fire absolute inset-0">
            <LoopVideo name="flammes" className="absolute top-1/2 left-1/2 aspect-video h-full max-w-none min-w-full -translate-x-[53%] -translate-y-1/2 object-cover" />
          </div>
          <h2 id="story-title" className="story-title absolute inset-0 flex flex-col items-center justify-between py-[13svh] text-center text-[min(12.6vw,15svh)] uppercase">
            <span className="story-t1 block">La magie</span>{' '}
            <span className="story-t2 block">du feu de bois</span>
          </h2>
          <div className="story-pizza absolute inset-0 motion-safe:opacity-0 motion-reduce:hidden">
            <LoopVideo name="four" loop={false} manual className="size-full object-cover md:object-[58%_50%] max-md:landscape:object-[58%_50%]" />
            <div className="absolute inset-0 bg-linear-to-t from-black via-black/25 via-55% to-black/30" />
          </div>
          <div className="wrap story-late absolute inset-x-0 bottom-[12svh] short:bottom-[calc(100lvh-100svh+4.6rem)] motion-reduce:static motion-reduce:py-16">
            <p className="display max-w-[22ch] text-[clamp(1.9rem,4.3vw,4.2rem)] leading-[1.04]">
              Une pâte dorée, une cuisson maîtrisée et des ingrédients généreux.
            </p>
            <p className="mt-5 max-w-[42ch] text-lg short:mt-2 short:max-w-none short:text-base text-creme/90">Chez Moussa, chaque pizza est une invitation à partager un bon moment.</p>
          </div>
        </div>
      </div>
      <div className="bg-linear-to-b from-black to-charbon">
        <div className="wrap grid gap-14 pt-16 pb-32 lg:grid-cols-12 lg:gap-x-8 lg:pt-32 lg:pb-44">
          {shots.map((s) => (
            <figure key={s.src} data-depth={s.depth} className={`shot ${s.cls}`}>
              <div className={`overflow-hidden ${s.ratio}`}>
                <Photo name={`photo/${s.src}`} fallback={webp(`photo/${s.src}`, s.w > s.h ? 800 : 600, s.w)} sizes={`(min-width:1024px) ${s.size}vw, (max-width:767px) 66vw, 100vw`} width={s.w} height={s.h} alt={s.alt} className="size-full scale-[1.26] object-cover will-change-transform motion-reduce:scale-100" />
              </div>
              <figcaption className="display -mt-[0.52em] overflow-hidden pl-3 text-[clamp(2.6rem,6.4vw,6rem)] lg:pl-8">
                <span className="shot-label block pb-[0.12em]">{s.label}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
