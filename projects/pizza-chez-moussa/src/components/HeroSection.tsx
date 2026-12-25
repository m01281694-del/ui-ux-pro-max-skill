import { useEffect, useRef, type CSSProperties } from 'react'
import { ArrowRight, Phone } from 'lucide-react'
import { business } from '../data/business'
import { FrameSequence } from '../lib/frames'
import { gsap, onVisible, prefersReduced, saveData, useGSAP } from '../lib/motion'
import { Quad } from '../lib/quad'
import { onAnchor } from './Header'

const FRAG = `
uniform vec2 uRes,uMouse; uniform vec4 uRect; uniform sampler2D uA,uB;
uniform float uMix,uTime,uReveal,uDesk,uHover,uOut,uSteam;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
 vec2 uv=(p-uRect.xy)/uRect.zw;
 vec2 m=(uMouse-uRect.xy)/uRect.zw;
 // air chaud au-dessus de la pizza
 float hot=smoothstep(.95,.6,uv.y)*smoothstep(.05,.5,uv.y);
 vec2 q=uv+vec2(n(vec2(uv.x*11.,uv.y*9.+uTime*1.1))-.5,0.)*.0042*hot;
 vec3 c=mix(texture2D(uA,q).rgb,texture2D(uB,q).rgb,uMix);
 float bord=uv.x+(n(uv*vec2(5.,8.))-.5)*.16*uDesk+(uv.y-.6)*(uv.y-.6)*-.5*uDesk;
 float e=smoothstep(mix(0.,.03,uDesk),mix(.02,.40,uDesk),bord)*smoothstep(1.,.99,uv.x)*step(0.,uv.y)*step(uv.y,1.);
 e*=smoothstep(1.,.93,uv.y);
 c*=e;
 // vapeur, calculée seulement là où elle se voit
 float zone=smoothstep(.72,.5,uv.y)*smoothstep(-.15,.4,uv.y)*exp(-pow((uv.x-.58)*2.5,2.))*uSteam;
 if(zone>.02){
 vec2 s=vec2(uv.x*3.2,uv.y*2.6+uTime*.17);
 float away=exp(-dot(uv-m,uv-m)*22.)*uHover;
 s.x+=away*(uv.x-m.x)*9.;
 float w=fbm(s+fbm(s*1.4+uTime*.06)*1.3);
 c+=vec3(1.,.9,.78)*pow(w,2.6)*zone*.62*(1.-away*.5);
 }
 // lumière du curseur
 float d=length(p-uMouse)/uRes.y;
 c*=1.+uHover*.34*exp(-d*d*9.)-uHover*.05;
 c+=vec3(1.,.42,.12)*uHover*.035*exp(-d*d*7.);
 // la braise parcourt l'image, qui est déjà visible en pénombre
 float r=length((uv-vec2(.55,.72))*vec2(1.,1.5))+(.5-n(uv*7.))*.22;
 float f=uReveal*1.75;
 float on=smoothstep(f,f-.5,r);
 float rim=smoothstep(f,f-.2,r)*smoothstep(f-.5,f-.12,r);
 c=c*mix(.55,1.,on)+c*vec3(2.4,.7,.2)*rim*(1.-uReveal);
 c*=1.-uOut;
 c*=mix(.3,.25,uDesk)+mix(.7,.75,uDesk)*smoothstep(.02,.15,p.y/uRes.y);
 vec3 bg=vec3(.055,.039,.035);
 c=max(c,bg)+(h(p+uTime)-.5)*.012;
 gl_FragColor=vec4(c,1.);
}`

/** Grands écrans : séquence haute définition. */
const BIG = '(min-width: 700px) and (min-height: 700px)'

/** Ligne du titre, lettre par lettre. Animée en CSS : elle démarre au premier affichage, sans attendre le JavaScript. */
function Line({ text, from, className = '' }: { text: string; from: number; className?: string }) {
  return (
    <span className={`hero-line block ${className}`}>
      {[...text].map((c, i) =>
        c === ' ' ? ' ' : (
          <span key={i} className="hero-mask">
            <span className="hero-char" style={{ '--i': from + i } as CSSProperties}>
              {c}
            </span>
          </span>
        ),
      )}
    </span>
  )
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function HeroSection() {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  /** Valeurs animées par GSAP, lues par la boucle WebGL. */
  const s = useRef({ intro: 0, scroll: 0, reveal: 0, cam: 0 })

  // Scène
  useEffect(() => {
    if (prefersReduced() || !('createImageBitmap' in window)) return
    const st = s.current
    // Image à droite du texte : ordinateur, et téléphone tenu en paysage.
    const desk = window.matchMedia('(min-width: 1024px), (orientation: landscape) and (max-height: 33.9rem)')
    // Même règle que <picture> et que le préchargement.
    const small = !window.matchMedia(BIG).matches
    const count = small ? 36 : 71
    let el = canvas.current!
    let quad = Quad.create(el, FRAG)
    let visible = true
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 }
    let intro: gsap.core.Timeline | undefined

    const seq = new FrameSequence(
      count,
      (i) => `/hero/${small ? 'm' : 'd'}/${String(i + 1).padStart(2, '0')}.webp`,
      () => {
        if (quad) el.style.opacity = '1'
        // L'affiche a fait son travail : on la retire quand la scène la recouvre.
        gsap.set(root.current!.querySelector('.hero-poster'), { autoAlpha: 0, delay: quad ? 0.6 : 0 })
        intro = gsap
          .timeline()
          .to(st, { reveal: 1, duration: 2.2, ease: 'power2.out' }, 0)
          .to(st, { cam: 1, duration: 3.6, ease: 'power3.inOut' }, 0)
          .to(st, { intro: 1, duration: 4.2, ease: 'power1.inOut' }, 0.7)
      },
      small ? 4 : 5,
      saveData() ? 4 : 1,
    )

    /** Cadrage de l'image : part au ras de la pizza, remonte avec la part, puis avance au défilement. */
    const frame = (w: number, h: number) => {
      const d = desk.matches
      const zoom = lerp(1.22, 1, st.cam) * (1 + st.scroll * 0.14)
      let fw = (d ? 0.64 * w : 1.12 * w) * zoom
      if (d) fw = Math.max(fw, (h / 1.42) * zoom)
      const fh = (fw * 16) / 9
      const x = d ? w - fw + 0.02 * w : (w - fw) / 2
      const y = d ? h / 2 - fh * lerp(0.76, lerp(0.62, 0.53, st.scroll), st.cam) : -h * 0.15 - fh * lerp(0.2, 0, st.cam) - st.scroll * h * 0.04
      return { d, x, y, fw, fh }
    }
    const position = () => Math.min(1, st.intro * 0.56 + st.scroll * 0.44) * (count - 1)
    const out = () => gsap.utils.clamp(0, 1, (st.scroll - 0.8) / 0.2) * 0.75

    // ----- Rendu allégé : la même séquence sans WebGL. Le canvas n'est redessiné que lorsque l'image change ;
    // la caméra est une transformation CSS, gérée par le compositeur et non par le fil principal.
    let ctx: CanvasRenderingContext2D | null = null
    let box = { w: 0, h: 0 }
    let shown = -1
    let placed = ''
    let glide: Animation | undefined
    let ro: ResizeObserver | undefined
    const toLite = () => {
      quad?.destroy()
      quad = null
      // Un canvas déjà passé en WebGL ne peut pas changer de contexte : on le remplace.
      const c = document.createElement('canvas')
      c.className = 'hero-lite'
      c.setAttribute('aria-hidden', 'true')
      ctx = c.getContext('2d', { alpha: false })
      c.width = small ? 620 : 1080
      c.height = small ? 1102 : 1920
      el.after(c)
      el.style.display = 'none'
      el = c
      ro = new ResizeObserver(([e]) => {
        box = { w: e!.contentRect.width, h: e!.contentRect.height }
        placed = ''
        glide?.cancel()
        glide = undefined
      })
      ro.observe(c.parentElement!)
    }
    const lite = () => {
      const a = seq.nearest(Math.min(count - 1, Math.round(position() / 2) * 2))
      if (!a || !ctx || !box.w) return
      if (a.index !== shown) {
        ctx.drawImage(a.bitmap, 0, 0, el.width, el.height)
        shown = a.index
      }
      const place = () => {
        const { x, y, fw } = frame(box.w, box.h)
        return { transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(fw / el.width).toFixed(4)})`, opacity: ((0.55 + 0.45 * st.reveal) * (1 - out())).toFixed(3) }
      }
      // Mouvement d'ouverture : animation native, sans travail du fil principal.
      if (st.scroll < 0.002 && st.cam < 1) {
        if (glide) return
        if (!placed) {
          const from = place()
          const [cam, reveal] = [st.cam, st.reveal]
          st.cam = st.reveal = 1
          const to = place()
          st.cam = cam
          st.reveal = reveal
          glide = el.animate([from, to], { duration: 3600 * (1 - cam), easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' })
          return
        }
      }
      const at = place()
      const key = at.transform + at.opacity
      if (placed === key) return
      placed = key
      Object.assign(el.style, at)
      glide?.cancel()
      glide = undefined
    }

    // ----- Rendu WebGL, dont la qualité s'ajuste à la fluidité réellement constatée.
    // Les images mobiles font 620 px de large : au-delà de 1,4 on ne gagne aucun détail.
    const scales = small ? [1.4, 1.1, 0.85] : [1.5, 1.15, 0.85]
    let level = 0
    let slow = 0
    let sum = 0
    let base = 0
    let capped = false
    let seen = 0
    const watch = (dt: number) => {
      // Les longues pauses (onglet caché, chargement) ne comptent pas.
      if (dt > 250 || capped) return
      seen++
      sum += dt
      if (dt > 24) slow++
      if (seen < 45) return
      const avg = sum / seen
      if (slow > 18) {
        if (!level) base = avg
        // Baisser la qualité n'a rien changé : c'est l'écran qui est limité (mode économie d'énergie), pas le GPU.
        if (level === 2 && avg > base * 0.9 && avg < 40) {
          level = 1
          capped = true
        } else level++
      }
      seen = slow = sum = 0
      if (level > scales.length) toLite()
    }
    let up = [-1, -1]
    const full = (time: number, dt: number) => {
      const t = position()
      const i = Math.floor(t)
      const a = seq.nearest(i)
      if (!a) return
      const { w, h, dpr, cw, ch } = quad!.resize(scales[Math.min(level, scales.length - 1)])
      const b = seq.nearest(Math.min(count - 1, i + 1)) ?? a
      if (up[0] !== a.index && up[1] === a.index && up[0]! >= 0) {
        quad!.swap()
        up.reverse()
      }
      if (up[0] !== a.index) quad!.texture(0, 'uA', a.bitmap)
      if (up[1] !== b.index) quad!.texture(1, 'uB', b.bitmap)
      up = [a.index, b.index]

      const k = Math.min(dt, 50) / 16.667
      mouse.x = lerp(mouse.x, mouse.tx, 1 - 0.93 ** k)
      mouse.y = lerp(mouse.y, mouse.ty, 1 - 0.93 ** k)
      mouse.on = lerp(mouse.on, mouse.ton, 1 - 0.95 ** k)
      const px = (mouse.x / cw - 0.5) * mouse.on
      const py = (mouse.y / ch - 0.5) * mouse.on
      const { d, x, y, fw, fh } = frame(w, h)
      quad!.set('uRes', w, h)
      quad!.set('uRect', x - px * 22 * dpr, y - py * 16 * dpr, fw, fh)
      quad!.set('uMouse', mouse.x * dpr, mouse.y * dpr)
      quad!.set('uMix', b.index > a.index ? gsap.utils.clamp(0, 1, (t - a.index) / (b.index - a.index)) : 0)
      quad!.set('uTime', time % 1000)
      quad!.set('uReveal', st.reveal)
      quad!.set('uDesk', d ? 1 : 0)
      quad!.set('uHover', mouse.on)
      quad!.set('uOut', out())
      quad!.set('uSteam', level < 3 ? 1 : 0)
      quad!.draw()
      watch(dt)
    }
    if (!quad) toLite()
    const render = (time: number, dt: number) => {
      if (!visible) return
      if (quad) full(time, dt)
      else lite()
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      mouse.tx = e.clientX
      mouse.ty = e.clientY
      mouse.ton = 1
    }
    const gl = canvas.current!
    const lost = (e: Event) => {
      e.preventDefault()
      if (quad) toLite()
    }
    gl.addEventListener('webglcontextlost', lost)
    window.addEventListener('pointermove', move, { passive: true })
    gsap.ticker.add(render)
    const off = onVisible(root.current!, (v) => (visible = v))
    return () => {
      intro?.kill()
      off()
      ro?.disconnect()
      gsap.ticker.remove(render)
      gl.removeEventListener('webglcontextlost', lost)
      window.removeEventListener('pointermove', move)
      seq.destroy()
      quad?.destroy()
      if (el !== gl) el.remove()
      gl.style.display = ''
      st.intro = st.reveal = st.cam = 0
    }
  }, [])

  // Défilement
  useGSAP(
    () => {
      if (prefersReduced()) return
      const q = gsap.utils.selector(root)
      gsap.fromTo(s.current, { scroll: 0 }, { scroll: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.3 } })
      gsap
        .timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
        .to(q('.hero-scroll'), { opacity: 0, duration: 0.12 }, 0.02)
        .to(q('.hero-l1'), { xPercent: -26, opacity: 0, duration: 0.5, ease: 'power1.in' }, 0.12)
        .to(q('.hero-l2'), { xPercent: 26, opacity: 0, duration: 0.5, ease: 'power1.in' }, 0.12)
        .to(q('.hero-body'), { y: -70, opacity: 0, duration: 0.35, ease: 'power1.in' }, 0.1)
        .to({}, { duration: 0.3 })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="accueil" className="hero relative">
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-hidden short:min-h-0">
        <picture>
          <source media={`(prefers-reduced-motion: reduce) and ${BIG}`} srcSet="/hero/d/24.webp" />
          <source media="(prefers-reduced-motion: reduce)" srcSet="/hero/m/12.webp" />
          <source media={BIG} srcSet="/hero/d/01.webp" />
          <img src="/hero/m/01.webp" width={620} height={1102} alt="" className="hero-poster" fetchPriority="high" />
        </picture>
        <canvas ref={canvas} aria-hidden="true" className="hero-canvas absolute inset-0 size-full motion-reduce:hidden" />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-charbon/85 to-transparent" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[72%] bg-linear-to-t from-charbon via-charbon/75 via-45% to-transparent short:hidden lg:hidden" />
        <div className="hero-ui wrap relative flex h-full flex-col justify-end pb-[4.6rem] short:pb-6 lg:justify-center lg:pt-20 lg:pb-16">
          <h1 className="hero-title uppercase" aria-label="Le goût du feu. Le plaisir du partage.">
            <span aria-hidden="true" className="hero-l1 block">
              <Line text="Le goût" from={0} />
              <Line text="du feu." from={7} className="text-dore" />
            </span>
            <span aria-hidden="true" className="hero-l2 block">
              <Line text="Le plaisir" from={14} />
              <Line text="du partage." from={24} />
            </span>
          </h1>
          <div className="hero-body">
            <p style={{ '--i': 0 } as CSSProperties} className="hero-late mt-4 max-w-[34ch] short:mt-3 short:max-w-[44ch] text-[1rem] leading-snug text-creme/90 lg:mt-7 lg:text-[1.2rem]">
              Des pizzas généreuses, préparées avec passion et cuites au feu de bois. Bienvenue chez Moussa.
            </p>
            <div style={{ '--i': 1 } as CSSProperties} className="hero-late mt-5 flex gap-2 short:mt-4 max-[374px]:flex-wrap sm:gap-3 lg:mt-7">
              <a href="#carte" onClick={onAnchor('carte')} className="btn btn-dore max-sm:flex-1 max-[374px]:min-h-12 max-[374px]:py-2 max-sm:px-2 max-sm:text-[0.97rem]">
                Découvrir notre carte <ArrowRight size={19} aria-hidden="true" className="max-sm:hidden" />
              </a>
              <a href={business.phoneHref} className="btn btn-ligne max-sm:gap-2 max-sm:px-3 max-sm:text-[0.97rem] max-[374px]:min-h-12 max-[374px]:flex-1 max-[374px]:py-2">
                <Phone size={18} aria-hidden="true" /> Nous appeler
              </a>
            </div>
          </div>
        </div>
        <div className="hero-ui hero-scroll short:hidden wrap absolute inset-x-0 bottom-0 flex items-end justify-center lg:bottom-0 lg:justify-start">
          <a href="#savoir-faire" onClick={onAnchor('savoir-faire')} style={{ '--i': 2 } as CSSProperties} className="hero-late flex items-center gap-3 text-[0.95rem] text-creme/85 lg:items-start">
            <span aria-hidden="true" className="scroll-cue" />
            <span className="max-lg:sr-only">Faites défiler</span>
          </a>
        </div>
      </div>
    </section>
  )
}
