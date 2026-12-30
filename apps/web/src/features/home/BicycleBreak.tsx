import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { PriceTag } from '../../components/PriceTag'
import { ProductPhoto } from '../../components/ProductPhoto'

export function BicycleBreak({ products }: { products: Product[] }) {
  const bicycle = products.find((p) => p.image_url?.includes('/bicycle.'))
  if (!bicycle) return null
  return (
    <section className="bicycle" aria-labelledby="bicycle-title">
      <ProductPhoto product={bicycle} />
      <div className="bicycle__text">
        <h2 id="bicycle-title">The city is flat.</h2>
        <p>
          <Link to={`/product/${bicycle.id}`}>{bicycle.name}</Link> <PriceTag amount={bicycle.price} size="large" />
        </p>
      </div>
    </section>
  )
}
