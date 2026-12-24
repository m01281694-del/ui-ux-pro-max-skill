import { useEffect, useRef } from 'react'
import { ArrowRight, Phone } from 'lucide-react'
import { business } from '../data/business'
import { FrameSequence } from '../lib/frames'
import { gsap, onVisible, prefersReduced, ScrollTrigger, SplitText, useGSAP } from '../lib/motion'
import { Quad } from '../lib/quad'
import { onAnchor } from './Header'

const FRAG = `
uniform vec2 uRes,uMouse; uniform vec4 uRect; uniform sampler2D uA,uB;
uniform float uMix,uTime,uReveal,uDesk,uHover,uOut;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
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
 // vapeur
 vec2 s=vec2(uv.x*3.2,uv.y*2.6+uTime*.17);
 float away=exp(-dot(uv-m,uv-m)*22.)*uHover;
 s.x+=away*(uv.x-m.x)*9.;
 float w=fbm(s+fbm(s*1.4+uTime*.06)*1.3);
 float zone=smoothstep(.72,.5,uv.y)*smoothstep(-.15,.4,uv.y)*exp(-pow((uv.x-.58)*2.5,2.));
 c+=vec3(1.,.9,.78)*pow(w,2.6)*zone*.62*(1.-away*.5);
 // lumière du curseur
 float d=length(p-uMouse)/uRes.y;
 c*=1.+uHover*.34*exp(-d*d*9.)-uHover*.05;
 c+=vec3(1.,.42,.12)*uHover*.035*exp(-d*d*7.);
 // apparition depuis la braise
 float r=length((uv-vec2(.55,.72))*vec2(1.,1.5))+(.5-n(uv*7.))*.22;
 float f=uReveal*1.75;
 float on=smoothstep(f,f-.5,r);
 float rim=smoothstep(f,f-.2,r)*smoothstep(f-.5,f-.12,r);
 c=c*on+c*vec3(2.4,.7,.2)*rim*(1.-uReveal);
 c*=1.-uOut;
 c*=mix(.3,.25,uDesk)+mix(.7,.75,uDesk)*smoothstep(.02,.15,p.y/uRes.y);
 vec3 bg=vec3(.055,.039,.035);
 c=max(c,bg)+(h(p+uTime)-.5)*.012;
 gl_FragColor=vec4(c,1.);
}`

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function HeroSection() {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  /** Valeurs animées par GSAP, lues par la boucle WebGL. */
  const s = useRef({ intro: 0, scroll: 0, reveal: 0, cam: 0 })

  // Scène
  useEffect(() => {
    if (prefersReduced()) return
    const el = canvas.current!
    const poster = root.current!.querySelector<HTMLElement>('.hero-poster')!
    const quad = Quad.create(el, FRAG)
    if (!quad || !('createImageBitmap' in window)) {
      el.style.display = 'none'
      gsap.to(poster, { opacity: 1, duration: 1.4 })
      return
    }
    const st = s.current
    const desk = window.matchMedia('(min-width: 1024px)')
    const small = Math.min(window.innerWidth, window.innerHeight) < 700
    const count = small ? 36 : 71
    const dir = small ? 'm' : 'd'
    let visible = true
    let up = [-1, -1]
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 }
    let intro: gsap.core.Timeline | undefined

    const seq = new FrameSequence(count, (i) => `/hero/${dir}/${String(i + 1).padStart(2, '0')}.webp`, () => {
      intro = gsap
        .timeline()
        .to(st, { reveal: 1, duration: 2.6, ease: 'power2.out' }, 0)
        .to(st, { cam: 1, duration: 3.6, ease: 'power3.inOut' }, 0)
        .to(st, { intro: 1, duration: 4.2, ease: 'power1.inOut' }, 0.7)
    })
    // Si la première image n'arrive jamais, l'affiche prend le relais.
    const rescue = window.setTimeout(() => st.reveal === 0 && gsap.to(poster, { opacity: 1, duration: 1 }), 9000)

    const render = (time: number) => {
      if (!visible) return
      const { w, h, dpr } = quad.resize(small ? 1.6 : 1.5)
      const d = desk.matches
      const t = Math.min(1, st.intro * 0.56 + st.scroll * 0.44) * (count - 1)
      const i = Math.floor(t)
      const a = seq.nearest(i)
      if (!a) return
      const b = seq.nearest(Math.min(count - 1, i + 1)) ?? a
      if (up[0] !== a.index) quad.texture(0, 'uA', a.bitmap)
      if (up[1] !== b.index) quad.texture(1, 'uB', b.bitmap)
      up = [a.index, b.index]

      mouse.x = lerp(mouse.x, mouse.tx, 0.07)
      mouse.y = lerp(mouse.y, mouse.ty, 0.07)
      mouse.on = lerp(mouse.on, mouse.ton, 0.05)
      const px = (mouse.x / el.clientWidth - 0.5) * mouse.on
      const py = (mouse.y / el.clientHeight - 0.5) * mouse.on

      // Caméra : part au ras de la pizza, remonte avec la part, puis avance au défilement.
      const zoom = lerp(1.22, 1, st.cam) * (1 + st.scroll * 0.14)
      let fw = (d ? 0.64 * w : 1.12 * w) * zoom
      if (d) fw = Math.max(fw, (h / 1.42) * zoom)
      const fh = (fw * 16) / 9
      const x = d ? w - fw + 0.02 * w : (w - fw) / 2
      const target = d ? lerp(0.62, 0.53, st.scroll) : 0.0
      const start = d ? 0.76 : 0.2
      const y = d ? h / 2 - fh * lerp(start, target, st.cam) : -h * 0.15 - fh * lerp(start, 0, st.cam) - st.scroll * h * 0.04
      quad.set('uRes', w, h)
      quad.set('uRect', x - px * 22 * dpr, y - py * 16 * dpr, fw, fh)
      quad.set('uMouse', mouse.x * dpr, mouse.y * dpr)
      quad.set('uMix', b.index > a.index ? t - i : 0)
      quad.set('uTime', time % 1000)
      quad.set('uReveal', st.reveal)
      quad.set('uDesk', d ? 1 : 0)
      quad.set('uHover', mouse.on)
      quad.set('uOut', gsap.utils.clamp(0, 1, (st.scroll - 0.8) / 0.2) * 0.75)
      quad.draw()
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      mouse.tx = e.clientX
      mouse.ty = e.clientY
      mouse.ton = 1
    }
    const lost = (e: Event) => {
      e.preventDefault()
      visible = false
      el.style.display = 'none'
      gsap.set(poster, { opacity: 1 })
    }
    el.addEventListener('webglcontextlost', lost)
    window.addEventListener('pointermove', move, { passive: true })
    gsap.ticker.add(render)
    const off = onVisible(root.current!, (v) => (visible = v && el.style.display !== 'none'))
    return () => {
      window.clearTimeout(rescue)
      intro?.kill()
      off()
      gsap.ticker.remove(render)
      el.removeEventListener('webglcontextlost', lost)
      window.removeEventListener('pointermove', move)
      seq.destroy()
      quad.destroy()
      st.intro = st.reveal = st.cam = 0
    }
  }, [])

  // Texte et défilement
  useGSAP(
    () => {
      if (prefersReduced()) return
      const q = gsap.utils.selector(root)
      let tl: gsap.core.Timeline | undefined
      let alive = true
      const play = () => {
        if (!alive) return
        const split = SplitText.create(q('.hero-line'), { type: 'chars', mask: 'chars', aria: 'none' })
        tl = gsap
          .timeline({ delay: 0.5 })
          .set(q('.hero-ui'), { visibility: 'visible' })
          .from(split.chars, { yPercent: 115, rotate: 9, duration: 1.15, stagger: 0.028, ease: 'power4.out' })
          .from(q('.hero-late'), { y: 26, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }, 1.15)
      }
      // La police d'affichage doit être prête avant le découpage en lettres.
      void Promise.race([document.fonts.load('80px "Rozha One"'), new Promise((r) => setTimeout(r, 1500))]).then(play, play)

      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (t) => gsap.to(s.current, { scroll: t.progress, duration: 0.35, overwrite: 'auto', ease: 'power2.out' }),
      })
      gsap
        .timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
        .to(q('.hero-scroll'), { opacity: 0, duration: 0.12 }, 0.02)
        .to(q('.hero-l1'), { xPercent: -26, opacity: 0, duration: 0.5, ease: 'power1.in' }, 0.12)
        .to(q('.hero-l2'), { xPercent: 26, opacity: 0, duration: 0.5, ease: 'power1.in' }, 0.12)
        .to(q('.hero-body'), { y: -70, opacity: 0, duration: 0.35, ease: 'power1.in' }, 0.1)
        .to({}, { duration: 0.3 })
      return () => {
        alive = false
        tl?.kill()
      }
    },
    { scope: root },
  )

  return (
    <section ref={root} id="accueil" className="hero relative">
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        <picture>
          <source media="(min-width: 700px)" srcSet="/hero/d/24.webp" />
          <img src="/hero/m/12.webp" width={620} height={1102} alt="" className="hero-poster" fetchPriority="low" />
        </picture>
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full motion-reduce:hidden" />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-charbon/85 to-transparent" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[72%] bg-linear-to-t from-charbon via-charbon/75 via-45% to-transparent lg:hidden" />
        <div className="hero-ui wrap relative flex h-full flex-col justify-end pb-[4.6rem] lg:justify-center lg:pt-20 lg:pb-16">
          <h1 className="hero-title uppercase" aria-label="Le goût du feu. Le plaisir du partage.">
            <span aria-hidden="true" className="hero-l1 block">
              <span className="hero-line block">Le goût</span>
              <span className="hero-line block text-dore">du feu.</span>
            </span>
            <span aria-hidden="true" className="hero-l2 block">
              <span className="hero-line block">Le plaisir</span>
              <span className="hero-line block">du partage.</span>
            </span>
          </h1>
          <div className="hero-body">
            <p className="hero-late mt-4 max-w-[34ch] text-[1rem] leading-snug text-creme/90 lg:mt-7 lg:text-[1.2rem]">
              Des pizzas généreuses, préparées avec passion et cuites au feu de bois. Bienvenue chez Moussa.
            </p>
            <div className="hero-late mt-5 flex gap-2 max-[374px]:flex-wrap sm:gap-3 lg:mt-7">
              <a href="#carte" onClick={onAnchor('carte')} className="btn btn-dore max-sm:flex-1 max-[374px]:min-h-12 max-[374px]:py-2 max-sm:px-2 max-sm:text-[0.97rem]">
                Découvrir notre carte <ArrowRight size={19} aria-hidden="true" className="max-sm:hidden" />
              </a>
              <a href={business.phoneHref} className="btn btn-ligne max-sm:gap-2 max-sm:px-3 max-sm:text-[0.97rem] max-[374px]:min-h-12 max-[374px]:flex-1 max-[374px]:py-2">
                <Phone size={18} aria-hidden="true" /> Nous appeler
              </a>
            </div>
          </div>
        </div>
        <div className="hero-ui hero-scroll wrap absolute inset-x-0 bottom-0 flex items-end justify-center lg:bottom-0 lg:justify-start">
          <a href="#savoir-faire" onClick={onAnchor('savoir-faire')} className="hero-late flex items-center gap-3 text-[0.95rem] text-creme/85 lg:items-start">
            <span aria-hidden="true" className="scroll-cue" />
            <span className="max-lg:sr-only">Faites défiler</span>
          </a>
        </div>
      </div>
    </section>
  )
}
