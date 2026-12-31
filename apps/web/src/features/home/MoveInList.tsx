import { useState } from 'react'
import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { ProductPhoto } from '../../components/ProductPhoto'
import { useCart } from '../../hooks/useCart'
import { useLang } from '../../hooks/useLang'
import type { Shelf } from '../../lib/shelves'

/** The first products on each shelf are the ones an empty room needs first. */
const PER_SHELF = 3

/** A packing list you can tick. One button puts everything that is ticked in the basket. */
export function MoveInList({ shelves }: { shelves: Shelf[] }) {
  const { t, say, sayShort, lira } = useLang()
  const { addToCart } = useCart()
  const rows = shelves
    .map((shelf) => ({ name: shelf.name, products: shelf.products.filter((p) => p.stock > 0).slice(0, PER_SHELF) }))
    .filter((row) => row.products.length > 0)

  // One thing per shelf is ticked at the start, to show how the list works.
  const [tickedIds, setTickedIds] = useState(() => rows.map((row) => row.products[0].id))
  const [added, setAdded] = useState(0)
  const ticked = rows.flatMap((row) => row.products).filter((product) => tickedIds.includes(product.id))
  const total = ticked.reduce((sum, product) => sum + product.price, 0)

  function toggle({ id }: Product) {
    setAdded(0)
    setTickedIds((before) => (before.includes(id) ? before.filter((other) => other !== id) : [...before, id]))
  }

  return (
    <section className="movein" id="move-in" aria-labelledby="movein-title">
      <div className="width">
        <h2 id="movein-title">{t.movein.title}</h2>
        <p className="movein__text">{t.movein.text}</p>
        <div className="movein__shelves">
          {rows.map((row) => (
            <fieldset key={row.name} data-shelf={row.name}>
              <legend>{say(row.name)}</legend>
              {row.products.map((product) => (
                <label key={product.id} className="tick">
                  <span className="tick__photo">
                    <ProductPhoto product={product} />
                  </span>
                  <span>
                    {sayShort(product.name)}
                    <small>{lira(product.price)}</small>
                  </span>
                  <input type="checkbox" checked={tickedIds.includes(product.id)} onChange={() => toggle(product)} />
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        <div className="movein__total">
          <p aria-live="polite">
            {added > 0 ? (
              <>
                {t.movein.added(added)} <Link to="/basket">{t.movein.open}</Link>
              </>
            ) : (
              <>
                {t.movein.total} <strong>{lira(total)}</strong>
              </>
            )}
          </p>
          <button
            type="button"
            className="button"
            disabled={ticked.length === 0 || added > 0}
            onClick={() => {
              addToCart(...ticked)
              setAdded(ticked.length)
            }}
          >
            {t.movein.add}
          </button>
        </div>
      </div>
    </section>
  )
}
