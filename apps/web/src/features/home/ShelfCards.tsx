import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { ProductPhoto } from '../../components/ProductPhoto'
import { lira } from '../../lib/format'
import { byPhoto, shelfPath, toShelves } from '../../lib/shelves'
import { SHOP } from '../../shop'

const CARDS = [
  {
    shelf: 'Sleep',
    photo: 'duvet',
    text: 'Duvet, sheets and pillow for a single bed. A mosquito net for summer, a heater for January.',
  },
  {
    shelf: 'Study',
    photo: 'desk-lamp',
    text: 'A lamp, a chair and a desk for exam week, and the plug adapter everybody forgets.',
  },
  {
    shelf: 'Cook',
    photo: 'saucepan',
    text: 'Pans, plates and a kettle. Enough for one shelf in a shared kitchen.',
  },
  {
    shelf: 'Wash',
    photo: 'laundry-basket',
    text: 'Towels, a drying rack, and a mop for tiled floors.',
  },
  {
    shelf: 'Get around',
    photo: 'suitcase',
    text: 'A bicycle with its lock and helmet, a suitcase, and an umbrella for December.',
  },
]

/** One card per shelf, so a new visitor sees at once what the shop sells. */
export function ShelfCards({ products }: { products: Product[] }) {
  const shelves = toShelves(products)
  const cards = CARDS.flatMap((card) => {
    const shelf = shelves.find(({ name }) => name === card.shelf)
    const cover = byPhoto(products, card.photo) ?? shelf?.products[0]
    return shelf && cover ? [{ ...card, cover, count: shelf.products.length, from: Math.min(...shelf.products.map((p) => p.price)) }] : []
  })
  if (cards.length === 0) return null

  return (
    <section className="home-section" aria-labelledby="shelf-cards-title">
      <div className="home-intro">
        <h2 id="shelf-cards-title">Five shelves, one room</h2>
        <p>
          Many student rooms in {SHOP.city} come with a bed, a wardrobe and not much else. We sorted the rest by
          what you do in a day, so you can shop in the order you need things.
        </p>
      </div>
      <div className="shelf-cards">
        {cards.map(({ shelf, text, cover, count, from }) => (
          <Link key={shelf} className="shelf-card" to={shelfPath(shelf)}>
            <div className="shelf-card__text">
              <h3>{shelf}</h3>
              <p>{text}</p>
              <p className="shelf-card__from">
                {count} products from <strong>{lira(from)}</strong>
              </p>
            </div>
            <ProductPhoto product={cover} />
          </Link>
        ))}
      </div>
    </section>
  )
}
