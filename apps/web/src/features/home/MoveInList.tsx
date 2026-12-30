import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { PriceTag } from '../../components/PriceTag'
import { ProductPhoto } from '../../components/ProductPhoto'
import { useCart } from '../../hooks/useCart'
import { lira, shortName, things } from '../../lib/format'
import { shelfPath, type Shelf } from '../../lib/shelves'
import { SHOP } from '../../shop'

/**
 * Columns, rows and the number of wide tiles that fill the picture without gaps.
 * The first tile takes 2 × 2 places, except when there are only a few.
 */
function mosaic(count: number) {
  if (count <= 1) return { columns: 1, rows: 1, wide: 0, big: false }
  if (count === 2) return { columns: 1, rows: 2, wide: 0, big: false }
  if (count === 4) return { columns: 2, rows: 2, wide: 0, big: false }
  const [columns, rows] = count === 3 ? [2, 3] : count <= 6 ? [3, 3] : count <= 9 ? [4, 3] : count <= 13 ? [4, 4] : [5, 4]
  return { columns, rows, wide: columns * rows - 4 - (count - 1), big: true }
}

/** The first products on each shelf are the ones an empty room needs first. */
const PER_SHELF = 3

/** The shelf whose first product gets the big place when the page opens. */
const OPENS_WITH = 'Wash'

/**
 * The opening of the shop: a packing list you can tick. Ticked things appear in
 * the picture and in the total, and one button puts them all in the basket.
 */
export function MoveInList({ shelves }: { shelves: Shelf[] }) {
  const rows = shelves
    .map((shelf) => ({ name: shelf.name, products: shelf.products.filter((p) => p.stock > 0).slice(0, PER_SHELF) }))
    .filter((row) => row.products.length > 0)
  const listed = rows.flatMap((row) => row.products)

  // One thing per shelf is ticked at the start, to show how the list works.
  const [tickedIds, setTickedIds] = useState(() => {
    const firsts = rows.map((row) => row.products[0])
    const lead = firsts.find((product) => product.category === OPENS_WITH)
    return [...new Set(lead ? [lead, ...firsts] : firsts)].map((product) => product.id)
  })
  const [added, setAdded] = useState(0)
  const { addToCart } = useCart()
  const calm = useReducedMotion()

  // Newest first, so the thing you just ticked gets the big place in the picture.
  const ticked = tickedIds.flatMap((id) => listed.find((product) => product.id === id) ?? [])
  const total = ticked.reduce((sum, product) => sum + product.price, 0)

  const { columns, rows: lines, wide, big } = mosaic(ticked.length)

  function toggle(product: Product) {
    setAdded(0)
    setTickedIds((before) =>
      before.includes(product.id) ? before.filter((id) => id !== product.id) : [product.id, ...before],
    )
  }

  function addAll() {
    addToCart(...ticked)
    setAdded(ticked.length)
  }

  return (
    <section className="movein" aria-labelledby="movein-title">
      <div className="movein__title">
        <h1 id="movein-title">Tick what your room is missing.</h1>
        <p>{SHOP.name} sells the basics to students moving into a room in {SHOP.city}.</p>
      </div>
      <div className="movein__list">
        {rows.map((row) => (
          <div key={row.name} className="movein__row" role="group" aria-label={row.name}>
            <h2>
              <Link to={shelfPath(row.name)}>{row.name}</Link>
            </h2>
            {row.products.map((product) => (
              <label key={product.id} className="tick">
                <input type="checkbox" checked={tickedIds.includes(product.id)} onChange={() => toggle(product)} />
                <span className="tick__name">{shortName(product.name)}</span>
                <span className="tick__price">{lira(product.price)}</span>
              </label>
            ))}
          </div>
        ))}
      </div>

      <div
        className={ticked.length > 7 ? 'movein__room movein__room--crowded' : 'movein__room'}
        style={{
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          gridTemplateRows: `repeat(${lines}, 1fr)`,
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {ticked.map((product, index) => (
            <motion.div
              key={product.id}
              className="movein__thing"
              style={{
                gridColumn: (big && index === 0) || (index > 0 && index <= wide) ? 'span 2' : undefined,
                gridRow: big && index === 0 ? 'span 2' : undefined,
              }}
              layout={!calm}
              initial={calm ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={calm ? undefined : { opacity: 0, scale: 0.85 }}
              transition={{ type: 'spring', duration: 0.45, bounce: 0.12 }}
            >
              <Link to={`/product/${product.id}`} aria-label={product.name}>
                <ProductPhoto product={product} eager />
                <PriceTag amount={product.price} size={index === 0 ? 'large' : 'small'} />
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
        {ticked.length === 0 && <p className="movein__empty">An empty room.</p>}
      </div>

      <div className="movein__total">
        <p aria-live="polite">
          {added > 0 ? (
            <>
              {things(added)} in your basket. <Link to="/basket">Open basket</Link>
            </>
          ) : (
            <>
              <strong>{lira(total)}</strong> for {things(ticked.length)}
            </>
          )}
        </p>
        <button type="button" className="button" disabled={ticked.length === 0 || added > 0} onClick={addAll}>
          Add to basket
        </button>
      </div>
    </section>
  )
}
