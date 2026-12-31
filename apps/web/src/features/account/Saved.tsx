import { Link } from 'react-router'
import { ProductCard } from '../../components/ProductCard'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useLang } from '../../hooks/useLang'
import { useAllProducts } from '../../hooks/useProducts'
import { useSaved } from '../../hooks/useSaved'

export function Saved() {
  const { t, say } = useLang()
  const { savedIds, toggle, isPending } = useSaved()
  const { data: products, error, refetch } = useAllProducts()
  if (error) return <Status error={error} retry={refetch} />
  if (!products || isPending) return <Status />
  const saved = products.filter((product) => savedIds.includes(product.id))
  return (
    <>
      <Title>{t.account.saved}</Title>
      <h1>{t.account.savedTitle}</h1>
      {saved.length === 0 ? (
        <div className="empty">
          <p>{t.account.savedEmpty}</p>
          <Link className="button" to="/shop">
            {t.account.look}
          </Link>
        </div>
      ) : (
        <div className="product-grid product-grid--narrow">
          {saved.map((product) => (
            <div key={product.id} className="saved">
              <ProductCard product={product} />
              <button
                type="button"
                className="link"
                onClick={() => toggle(product.id)}
                aria-label={t.account.removeSaved(say(product.name))}
              >
                {t.common.remove}
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
