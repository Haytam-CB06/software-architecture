import { Link } from 'react-router'
import type { Product } from '../../api/products'
import { ProductPhoto } from '../../components/ProductPhoto'
import { useTopReviews } from '../../hooks/useProducts'

/** The top review of the products people wrote about most, without those already shown higher up. */
const SHOWN_ABOVE = ['plug-adapter', 'water-pump', 'heater', 'bicycle']

export function Voices({ products }: { products: Product[] }) {
  const talkedAbout = products
    .filter((product) => !SHOWN_ABOVE.some((photo) => product.image_url?.includes(`/${photo}.`)))
    .sort((a, b) => (b.rating_count ?? 0) - (a.rating_count ?? 0) || (b.rating_avg ?? 0) - (a.rating_avg ?? 0))
    .slice(0, 3)
    .filter((product) => product.rating_count)
  if (talkedAbout.length === 0) return null

  return (
    <section className="voices" aria-labelledby="voices-title">
      <div className="home-intro">
        <h2 id="voices-title">From people who moved in</h2>
        <p>Customers can review every product. These are the ones people wrote about most.</p>
      </div>
      <div className="voices__cards">
        {talkedAbout.map((product) => (
          <Voice key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}

function Voice({ product }: { product: Product }) {
  const { data: reviews } = useTopReviews(product.id)
  const review = reviews?.[0]
  if (!review) return null
  return (
    <figure className="voice">
      <ProductPhoto product={product} />
      <blockquote>{review.comment}</blockquote>
      <figcaption>
        {review.author_name} about the <Link to={`/product/${product.id}`}>{product.name}</Link>, {review.rating} out
        of 5
      </figcaption>
    </figure>
  )
}
