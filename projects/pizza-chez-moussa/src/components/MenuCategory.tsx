import type { MenuCategory as Category } from '../data/menu'
import { PizzaCard } from './PizzaCard'

export function MenuCategory({ category, active, onPreview }: { category: Category; active: boolean; onPreview: (photo?: string) => void }) {
  return (
    <div role="tabpanel" id={`panel-${category.id}`} aria-labelledby={`tab-${category.id}`} hidden={!active} tabIndex={0} className="outline-offset-8">
      {category.groups.map((g) => (
        <section key={g.title} aria-label={g.title} className="mb-14 last:mb-0">
          <div className="mb-5 flex flex-wrap items-baseline gap-x-5 gap-y-1 lg:px-4" data-card>
            <h3 className="text-[2.1rem] text-cerise lg:text-[2.7rem]">{g.title}</h3>
            {g.note && <p className="text-bordeaux/80">{g.note}</p>}
          </div>
          <ul className="grid lg:grid-cols-2 lg:gap-x-6">
            {g.items.map((item) => (
              <PizzaCard key={item.name} item={item} onPreview={onPreview} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
