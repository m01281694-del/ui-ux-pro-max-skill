import { useEffect, useRef, useState } from 'react'
import { gsap, onVisible, prefersReduced } from '../lib/motion'
import { Quad } from '../lib/quad'

const FRAG = `
uniform vec2 uRes; uniform sampler2D uA,uB; uniform float uT,uArA,uTime;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 cover(vec2 u,float ar){float r=uRes.x/uRes.y;vec2 s=r>ar?vec2(1.,ar/r):vec2(r/ar,1.);return (u-.5)*s+.5;}
void main(){
 vec2 u=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes;
 // l'image fond vers le bas comme du fromage, par colonnes irrégulières
 float col=n(vec2(u.x*9.,3.))*.55+n(vec2(u.x*26.,9.))*.2;
 float t=clamp((uT*1.9-u.y*.55-col*.6),0.,1.); t=t*t*(3.-2.*t);
 vec2 a=u; a.y-=t*(.35+col*.5); 
 vec2 b=u; b.y+=(1.-t)*.14*col; b=(b-.5)*(1.+.12*(1.-t))+.5;
 vec3 ca=texture2D(uA,cover(a,uArA)).rgb, cb=texture2D(uB,cover(b,uArA)).rgb;
 float edge=t*(1.-t)*4.;
 gl_FragColor=vec4(mix(ca,cb,t)+vec3(.32,.13,.02)*edge*.5,1.);
}`

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, ko) => {
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => ok(im)
    im.onerror = ko
    im.src = src
  })

/** Photo de la carte. Change d'image avec une transition « fondante » en WebGL, ou un simple fondu sans WebGL. */
export function PhotoMorph({ name, alt, className = '' }: { name: string; alt: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const photo = useRef<HTMLImageElement>(null)
  const [shown, setShown] = useState(name)
  const engine = useRef<{ go: (n: string) => void } | null>(null)

  useEffect(() => {
    if (prefersReduced()) return
    const el = canvas.current!
    let quad: Quad | null = null
    let cur: HTMLImageElement | null = null
    let token = 0
    let tween: gsap.core.Tween | undefined
    const st = { t: 1 }
    const draw = () => {
      if (!quad) return
      const { w, h } = quad.resize(1.5)
      quad.set('uRes', w, h)
      quad.set('uT', st.t)
      quad.draw()
    }
    const src = (n: string) => `/img/menu/${n}${el.clientWidth * Math.min(devicePixelRatio, 1.5) < 560 ? '-s' : ''}.webp`
    engine.current = {
      async go(n) {
        const my = ++token
        try {
          const im = await load(src(n))
          if (my !== token) return
          if (!quad) {
            quad = Quad.create(el, FRAG)
            if (!quad) {
              engine.current = null
              setShown(n)
              return
            }
            quad.set('uArA', 0.8)
          }
          tween?.kill()
          quad.texture(0, 'uA', cur ?? im)
          quad.texture(1, 'uB', im)
          const first = !cur
          cur = im
          st.t = first ? 1 : 0
          setShown(n)
          if (first) return
          draw()
          el.style.visibility = 'visible'
          // Le canvas ne sert que pendant la transition : au repos, c'est la vraie image qui s'affiche.
          tween = gsap.to(st, {
            t: 1,
            duration: 1.15,
            ease: 'power2.inOut',
            onUpdate: draw,
            onComplete: () => {
              const rest = () => my === token && (el.style.visibility = 'hidden')
              void photo.current!.decode().then(rest, rest)
            },
          })
        } catch {
          setShown(n)
        }
      },
    }
    const lost = () => {
      el.style.visibility = 'hidden'
      engine.current = null
    }
    el.addEventListener('webglcontextlost', lost)
    const ro = new ResizeObserver(() => draw())
    ro.observe(el)
    // N'initialise le WebGL qu'à l'approche de la carte.
    const off = onVisible(el, (v) => v && !cur && engine.current?.go(latest.current), '60% 0px')
    return () => {
      token++
      off()
      ro.disconnect()
      tween?.kill()
      el.removeEventListener('webglcontextlost', lost)
      quad?.destroy()
      engine.current = null
    }
  }, [])

  const latest = useRef(name)
  useEffect(() => {
    const changed = latest.current !== name
    latest.current = name
    if (!changed) return
    // Petit délai : évite d'enchaîner les transitions quand on balaie la liste.
    const id = window.setTimeout(() => (engine.current ? engine.current.go(name) : setShown(name)), 90)
    return () => window.clearTimeout(id)
  }, [name])

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <img ref={photo} src={`/img/menu/${shown}.webp`} srcSet={`/img/menu/${shown}-s.webp 520w, /img/menu/${shown}.webp 1000w`} sizes="(min-width:1024px) 38vw, 92vw" width={1000} height={1250} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 invisible size-full" />
    </div>
  )
}
