import { useState } from 'react'
import { Link } from 'react-router'
import { ProductCard } from '../../components/ProductCard'
import { shelfPath, type Shelf } from '../../lib/shelves'

const SHOWN = 7

export function ShelfBrowser({ shelves }: { shelves: Shelf[] }) {
  const [open, setOpen] = useState('Study')
  const shelf = shelves.find((s) => s.name === open) ?? shelves[0]
  if (!shelf) return null

  // The most expensive thing is usually the biggest one, so it gets the big place.
  const biggest = shelf.products.reduce((a, b) => (b.price > a.price ? b : a))
  const shown = [biggest, ...shelf.products.filter((product) => product !== biggest)].slice(0, SHOWN)

  return (
    <section className="shelves" aria-labelledby="shelves-title">
      <div className="home-intro">
        <h2 id="shelves-title">Everything, shelf by shelf</h2>
        <p>Choose a shelf and look through it here. The plus puts a thing straight into your basket.</p>
      </div>
      <div className="shelves__names" role="group" aria-label="Choose a shelf">
        {shelves.map(({ name, products }) => (
          <button key={name} type="button" aria-pressed={name === shelf.name} onClick={() => setOpen(name)}>
            {name} <span>{products.length}</span>
          </button>
        ))}
      </div>
      <div className="shelves__products">
        {shown.map((product, index) => (
          <ProductCard key={product.id} product={product} large={index === 0} />
        ))}
      </div>
      <Link className="more" to={shelfPath(shelf.name)}>
        See all {shelf.products.length} in {shelf.name}
      </Link>
    </section>
  )
}
