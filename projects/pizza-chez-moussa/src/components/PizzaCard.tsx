import { Photo } from './Photo'
import { formatPrice, SHOW_COMPOSITIONS, type MenuItem } from '../data/menu'

export function PizzaCard({ item, onPreview }: { item: MenuItem; onPreview: (photo?: string) => void }) {
  const showDesc = item.desc && (SHOW_COMPOSITIONS || item.star)
  const thumb = item.photo?.startsWith('sig-') ? item.photo.slice(4) : null
  return (
    <li className="card" data-card onPointerEnter={(e) => e.pointerType === 'mouse' && onPreview(item.photo)}>
      <div className="flex h-full gap-4 px-1 py-4 lg:px-4 lg:py-5">
        {thumb && (
          <div className="flex size-20 flex-none items-center justify-center lg:hidden">
            <Photo name={`sig/${thumb}`} fallback={`/img/sig/${thumb}-s.webp 760w`} sizes="80px" alt="" width={160} height={160} className="max-h-full max-w-full object-contain" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-4">
            <h4 className="display text-[1.5rem] leading-[1.08] lg:text-[1.65rem]">{item.name}</h4>
            <p className="card-price display num flex-none text-[1.7rem] leading-none lg:text-[1.95rem]">
              {formatPrice(item.price)}&nbsp;€
            </p>
          </div>
          {showDesc && <p className="card-desc mt-1.5 max-w-[46ch] text-[0.98rem] leading-snug">{item.desc}</p>}
          {item.star && <p className="mt-2 inline-block bg-dore px-2 py-0.5 text-sm font-semibold text-bordeaux">La signature de la maison</p>}
        </div>
      </div>
    </li>
  )
}
