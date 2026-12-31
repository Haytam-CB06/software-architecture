import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { ProductCard } from '../../components/ProductCard'
import { useLang } from '../../hooks/useLang'

const SHOWN = 8

export function BestRated({ products }: { products: Product[] }) {
  const { t } = useLang()
  const best = products
    .filter((product) => product.rating_count && product.stock > 0)
    .sort((a, b) => (b.rating_avg ?? 0) - (a.rating_avg ?? 0) || (b.rating_count ?? 0) - (a.rating_count ?? 0))
    .slice(0, SHOWN)
  if (best.length === 0) return null

  return (
    <section className="width section" aria-labelledby="rated-title">
      <div className="section__head">
        <h2 id="rated-title">{t.home.rated}</h2>
        <Link to="/shop?sort=rated">{t.home.ratedAll}</Link>
      </div>
      <div className="product-grid">
        {best.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
