import { useEffect, useRef, useState } from 'react'
import { gsap, onVisible, prefersReduced } from '../lib/motion'
import { widths } from '../data/images'
import { Quad } from '../lib/quad'
import { Photo, webp } from './Photo'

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

/** Décodage hors du fil principal : l'envoi à la carte graphique ne bloque pas l'interface. */
const load = async (src: string) => {
  const r = await fetch(src)
  if (!r.ok) throw new Error(src)
  return createImageBitmap(await r.blob())
}

const fit = 'absolute inset-0 size-full object-cover'

/** Photo de la carte. Change d'image avec une transition « fondante » en WebGL, ou un simple fondu sans WebGL. */
export function PhotoMorph({ name, alt, className = '' }: { name: string; alt: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const photo = useRef<HTMLImageElement>(null)
  /** Tant qu'aucune transition n'a eu lieu, le navigateur choisit la taille ; ensuite, url est le fichier déjà chargé. */
  const [{ shown, url }, setShown] = useState<{ shown: string; url?: string }>({ shown: name })
  const engine = useRef<{ go: (n: string, prime?: boolean) => void } | null>(null)

  useEffect(() => {
    if (prefersReduced()) return
    const el = canvas.current!
    let quad: Quad | null = null
    let cur: ImageBitmap | null = null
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
    const src = (n: string) => {
      const need = el.clientWidth * Math.min(devicePixelRatio, 1.8)
      if (!photo.current!.currentSrc.endsWith('.avif')) return `/img/menu/${n}${need < 560 ? '-s' : ''}.webp`
      const ws = widths[`menu/${n}`]!
      return `/img/menu/${n}-${ws.find((w) => w >= need) ?? ws.at(-1)}.avif`
    }
    engine.current = {
      async go(n, prime) {
        const my = ++token
        try {
          const file = src(n)
          const im = await load(file)
          if (my !== token) return im.close()
          if (!quad) {
            quad = Quad.create(el, FRAG)
            if (!quad) {
              engine.current = null
              if (!prime) setShown({ shown: n, url: file })
              return
            }
            quad.set('uArA', 0.8)
          }
          tween?.kill()
          quad.texture(0, 'uA', cur ?? im)
          quad.texture(1, 'uB', im)
          const first = !cur
          cur?.close()
          cur = im
          st.t = first ? 1 : 0
          if (prime) return
          setShown({ shown: n, url: file })
          draw()
          el.style.visibility = 'visible'
          // Le canvas ne sert que pendant la transition : au repos, c'est la vraie image qui s'affiche.
          tween = gsap.to(st, {
            t: 1,
            duration: 1,
            ease: 'power2.inOut',
            onUpdate: draw,
            onComplete: () => {
              const rest = () => my === token && (el.style.visibility = 'hidden')
              void photo.current!.decode().then(rest, rest)
            },
          })
        } catch {
          setShown({ shown: n })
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
    const off = onVisible(el, (v) => v && !cur && engine.current?.go(latest.current, true), '60% 0px')
    return () => {
      token++
      off()
      ro.disconnect()
      tween?.kill()
      el.removeEventListener('webglcontextlost', lost)
      cur?.close()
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
    const id = window.setTimeout(() => (engine.current ? engine.current.go(name) : setShown({ shown: name })), 60)
    return () => window.clearTimeout(id)
  }, [name])

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {url ? (
        <img ref={photo} src={url} width={1000} height={1250} alt={alt} decoding="async" className={fit} />
      ) : (
        <Photo ref={photo} name={`menu/${shown}`} fallback={webp(`menu/${shown}`, 520, 1000)} sizes="(min-width:1024px) 32vw, (max-width:767px) 64vw, 92vw" width={1000} height={1250} alt={alt} className={fit} />
      )}
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 invisible size-full" />
    </div>
  )
}
