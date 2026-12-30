import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { fetchProducts, type Product } from '../../api/products'
import { ProductCard } from '../../components/ProductCard'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { SHELF_ORDER } from '../../shop'
import './catalog.css'

const SORTS: Record<string, { label: string; compare?: (a: Product, b: Product) => number }> = {
  '': { label: 'Best match' },
  cheap: { label: 'Cheapest first', compare: (a, b) => a.price - b.price },
  expensive: { label: 'Most expensive first', compare: (a, b) => b.price - a.price },
  rated: { label: 'Best rated first', compare: (a, b) => (b.rating_avg ?? 0) - (a.rating_avg ?? 0) },
}
const PRICES = [150, 500, 1000, 2000]

/** Every filter lives in the address, so Back works and a search can be shared. */
export function ShopPage() {
  const [address, setAddress] = useSearchParams()
  const q = address.get('q') ?? ''
  const category = address.get('category') ?? ''
  const max = address.get('max') ?? ''
  const sort = address.get('sort') ?? ''
  const inStock = address.get('stock') === '1'

  const { data, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['products', { q, category, max, inStock }],
    queryFn: () =>
      fetchProducts({ q, category, max_price: Number(max) || undefined, in_stock_only: inStock, limit: 100 }),
    placeholderData: (before) => before,
  })
  const products = data && SORTS[sort]?.compare ? [...data].sort(SORTS[sort].compare) : data

  /** The address with one filter changed. An empty value removes the filter. */
  function withFilter(name: string, value: string) {
    const next = new URLSearchParams(address)
    if (value) next.set(name, value)
    else next.delete(name)
    return next
  }
  const change = (name: string, value: string) => setAddress(withFilter(name, value), { replace: true })

  const heading = q ? `Results for “${q}”` : category || 'Everything'
  return (
    <section className="page">
      <Title>{heading}</Title>
      <h1>{heading}</h1>
      <nav className="shelf-links" aria-label="Shelves">
        {['', ...SHELF_ORDER].map((name) => (
          <Link key={name} to={`/shop?${withFilter('category', name)}`} aria-current={name === category ? 'page' : undefined}>
            {name || 'Everything'}
          </Link>
        ))}
      </nav>
      <div className="filters">
        <label>
          Price{' '}
          <select value={max} onChange={(event) => change('max', event.target.value)}>
            <option value="">Any price</option>
            {PRICES.map((price) => (
              <option key={price} value={price}>
                Up to ₺{price}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sort{' '}
          <select value={sort} onChange={(event) => change('sort', event.target.value)}>
            {Object.entries(SORTS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={inStock} onChange={(event) => change('stock', event.target.checked ? '1' : '')} />{' '}
          Only in stock
        </label>
        {products && (
          <p role="status">
            {products.length} {products.length === 1 ? 'product' : 'products'}
          </p>
        )}
      </div>

      {error ? (
        <Status error={error} retry={refetch} />
      ) : !products ? (
        <Status />
      ) : products.length === 0 ? (
        <div className="empty">
          <h2>Nothing here.</h2>
          <p>Try a shorter word, or remove a filter.</p>
          <Link className="button" to="/shop">
            Show everything
          </Link>
        </div>
      ) : (
        <div className="product-grid" aria-busy={isPlaceholderData}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  )
}
