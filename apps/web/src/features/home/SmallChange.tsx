import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { lira } from '../../lib/format'

const LIMIT = 150

/** The cheapest things as a plain price list, like the board at a corner shop. */
export function SmallChange({ products }: { products: Product[] }) {
  const cheap = products.filter((p) => p.price <= LIMIT && p.stock > 0).sort((a, b) => a.price - b.price)
  if (cheap.length < 3) return null

  return (
    <section className="small-change" aria-labelledby="small-change-title">
      <div>
        <h2 id="small-change-title">Under {lira(LIMIT)}</h2>
        <p>The small things you only notice when they are missing.</p>
      </div>
      <ul>
        {cheap.map((product) => (
          <li key={product.id}>
            <Link to={`/product/${product.id}`}>
              <span>{product.name}</span>
              <strong>{lira(product.price)}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
