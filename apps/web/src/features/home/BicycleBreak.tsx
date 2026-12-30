import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { PriceTag } from '../../components/PriceTag'
import { ProductPhoto } from '../../components/ProductPhoto'
import { byPhoto } from '../../lib/shelves'

export function BicycleBreak({ products }: { products: Product[] }) {
  const bicycle = byPhoto(products, 'bicycle')
  if (!bicycle) return null
  return (
    <section className="bicycle" aria-labelledby="bicycle-title">
      <ProductPhoto product={bicycle} />
      <div className="bicycle__text">
        <div>
          <h2 id="bicycle-title">The city is flat.</h2>
          <p>The university and the old town are a short ride apart.</p>
        </div>
        <p className="bicycle__buy">
          <Link to={`/product/${bicycle.id}`}>{bicycle.name}</Link> <PriceTag amount={bicycle.price} size="large" />
        </p>
      </div>
    </section>
  )
}
