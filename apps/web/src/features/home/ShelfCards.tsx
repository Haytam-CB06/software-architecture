import { Link } from 'react-router'
import { ProductPhoto } from '../../components/ProductPhoto'
import { useLang } from '../../hooks/useLang'
import { byPhoto, shelfPath, type Shelf } from '../../lib/shelves'

const COVERS: Record<string, string> = {
  Sleep: 'pillow',
  Study: 'desk-lamp',
  Cook: 'saucepan',
  Wash: 'laundry-basket',
  'Get around': 'bicycle',
}

/** One card per shelf, each in its own green. The same green is behind all products of that shelf. */
export function ShelfCards({ shelves }: { shelves: Shelf[] }) {
  const { t, say, lira, line } = useLang()
  return (
    <section className="width section" aria-labelledby="shelves-title">
      <h2 id="shelves-title">{t.home.shelves}</h2>
      <div className="shelf-cards">
        {shelves.map(({ name, products }) => (
          <Link key={name} className="shelf-card" data-shelf={name} to={shelfPath(name)}>
            <ProductPhoto product={byPhoto(products, COVERS[name]) ?? products[0]} />
            <h3>{say(name)}</h3>
            <p>
              {line(t.common.products(products.length), t.home.from(lira(Math.min(...products.map((product) => product.price)))))}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
}
