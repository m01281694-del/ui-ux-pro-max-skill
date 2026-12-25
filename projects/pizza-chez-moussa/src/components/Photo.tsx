import type { ComponentProps, Ref } from 'react'
import { widths } from '../data/images'

type Props = Omit<ComponentProps<'img'>, 'src' | 'srcSet'> & { name: string; fallback: string; sizes: string; ref?: Ref<HTMLImageElement> }

/** Photo adaptative : AVIF en plusieurs tailles, WebP pour les navigateurs plus anciens. name = « dossier/fichier ». */
export function Photo({ name, fallback, sizes, ...img }: Props) {
  return (
    <picture className="contents">
      <source type="image/avif" srcSet={widths[name]!.map((w) => `/img/${name}-${w}.avif ${w}w`).join(', ')} sizes={sizes} />
      <img loading="lazy" decoding="async" src={`/img/${name}.webp`} srcSet={fallback} sizes={sizes} {...img} />
    </picture>
  )
}

/** srcset WebP : la petite version (-s) et l'originale. */
export const webp = (name: string, small: number, full: number) => `/img/${name}-s.webp ${small}w, /img/${name}.webp ${full}w`
