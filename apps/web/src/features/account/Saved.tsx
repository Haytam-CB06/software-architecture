import { Link } from 'react-router'
import { ProductCard } from '../../components/ProductCard'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useAllProducts } from '../../hooks/useProducts'
import { useSaved } from '../../hooks/useSaved'
import '../catalog/catalog.css'

export function Saved() {
  const { savedIds, toggle, isPending } = useSaved()
  const { data: products, error, refetch } = useAllProducts()
  if (error) return <Status error={error} retry={refetch} />
  if (!products || isPending) return <Status />
  const saved = products.filter((product) => savedIds.includes(product.id))
  return (
    <>
      <Title>Saved</Title>
      <h1>Saved for later</h1>
      {saved.length === 0 ? (
        <p>
          Nothing saved. Open a <Link to="/shop">product</Link> and choose “Save for later”.
        </p>
      ) : (
        <div className="product-grid product-grid--narrow">
          {saved.map((product) => (
            <div key={product.id}>
              <ProductCard product={product} />
              <button type="button" className="link" onClick={() => toggle(product.id)} aria-label={`Remove ${product.name} from saved`}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
