import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { ProductPhoto } from '../../components/ProductPhoto'
import { useLang } from '../../hooks/useLang'
import { byPhoto } from '../../lib/shelves'

/** What is different about a room here, and the thing that solves it. */
export function GoodToKnow({ products }: { products: Product[] }) {
  const { t, say, lira, line } = useLang()
  const facts = [
    { photo: 'plug-adapter', title: t.facts.sockets, text: t.facts.socketsText },
    { photo: 'water-pump', title: t.facts.water, text: t.facts.waterText },
    { photo: 'heater', title: t.facts.cold, text: t.facts.coldText },
  ].flatMap((fact) => {
    const product = byPhoto(products, fact.photo)
    return product ? [{ ...fact, product }] : []
  })
  if (facts.length === 0) return null

  return (
    <section className="width section" aria-labelledby="facts-title">
      <h2 id="facts-title">{t.facts.title}</h2>
      <div className="facts">
        {facts.map(({ title, text, product }) => (
          <div key={product.id} className="fact">
            <ProductPhoto product={product} />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
              <Link to={`/product/${product.id}`}>
                {line(say(product.name), lira(product.price))}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
