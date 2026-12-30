import { useState } from 'react'
import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { ProductPhoto } from '../../components/ProductPhoto'
import { useCart } from '../../hooks/useCart'
import { lira } from '../../lib/format'
import { byPhoto } from '../../lib/shelves'

const SETS = [
  {
    title: 'The first night',
    text: 'You land late and the bed is bare. These four things get you to the morning.',
    photos: ['duvet', 'bed-sheets', 'pillow', 'towels'],
  },
  {
    title: 'A desk that works',
    text: 'One socket behind the wardrobe is not enough for a laptop, a lamp and a phone.',
    photos: ['desk-lamp', 'extension-lead', 'laptop-stand', 'notebook'],
  },
  {
    title: 'Tea for the neighbours',
    text: 'Somebody will knock in the first week. It helps to have more than one glass.',
    photos: ['kettle', 'tea-glasses', 'cezve', 'mug'],
  },
  {
    title: 'Laundry day',
    text: 'For most of the year the sun does the drying. You only need something to hang it on.',
    photos: ['laundry-basket', 'drying-rack', 'clothes-pegs', 'hangers'],
  },
]

/** Products that belong together. One button puts the whole set in the basket. */
export function RoomSets({ products }: { products: Product[] }) {
  const sets = SETS.map((set) => ({
    ...set,
    products: set.photos.flatMap((photo) => byPhoto(products, photo) ?? []).filter((product) => product.stock > 0),
  })).filter((set) => set.products.length > 1)
  if (sets.length === 0) return null

  return (
    <section className="home-section" aria-labelledby="sets-title">
      <div className="home-intro">
        <h2 id="sets-title">No time to choose?</h2>
        <p>
          Take a ready set. Each one solves one evening of your first week. You can still remove single things in
          the basket.
        </p>
      </div>
      <div className="room-sets">
        {sets.map((set) => (
          <RoomSet key={set.title} {...set} />
        ))}
      </div>
    </section>
  )
}

function RoomSet({ title, text, products }: { title: string; text: string; products: Product[] }) {
  const { addToCart } = useCart()
  const [added, setAdded] = useState(false)
  const total = products.reduce((sum, product) => sum + product.price, 0)

  return (
    <article className="room-set">
      <div className="room-set__photos">
        {products.map((product) => (
          <ProductPhoto key={product.id} product={product} />
        ))}
      </div>
      <div className="room-set__text">
        <h3>{title}</h3>
        <p>{text}</p>
        <ul>
          {products.map((product) => (
            <li key={product.id}>
              <Link to={`/product/${product.id}`}>{product.name}</Link>
              <span>{lira(product.price)}</span>
            </li>
          ))}
        </ul>
        <div className="room-set__buy">
          <strong>{lira(total)}</strong>
          {added ? (
            <p role="status">
              In your basket. <Link to="/basket">Open basket</Link>
            </p>
          ) : (
            <button
              type="button"
              className="button"
              aria-label={`Add the set “${title}” to basket`}
              onClick={() => {
                addToCart(...products)
                setAdded(true)
              }}
            >
              Add the set
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
