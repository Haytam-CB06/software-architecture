import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { fetchProducts, type Product } from '../../api/products'
import { ProductCard } from '../../components/ProductCard'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useLang } from '../../hooks/useLang'
import { useAllProducts } from '../../hooks/useProducts'
import { SHELF_ORDER } from '../../shop'
import './catalog.css'

const SORTS: Record<string, (a: Product, b: Product) => number> = {
  cheap: (a, b) => a.price - b.price,
  expensive: (a, b) => b.price - a.price,
  rated: (a, b) => (b.rating_avg ?? 0) - (a.rating_avg ?? 0) || (b.rating_count ?? 0) - (a.rating_count ?? 0),
}
const PRICES = [150, 500, 1000, 2000]

/** Makes "Yastık" and "yastik", or "أ" and "ا", the same, because many people type without the extra marks. */
const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ı', 'i')

/** Every filter lives in the address, so Back works and a search can be shared. */
export function ShopPage() {
  const { t, say, lira, lang } = useLang()
  const [address, setAddress] = useSearchParams()
  const q = address.get('q') ?? ''
  const category = address.get('category') ?? ''
  const max = address.get('max') ?? ''
  const sort = address.get('sort') ?? ''
  const inStock = address.get('stock') === '1'

  const { data: found, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['products', { q, category, max, inStock }],
    queryFn: () =>
      fetchProducts({ q, category, max_price: Number(max) || undefined, in_stock_only: inStock, limit: 100 }),
    placeholderData: (before) => before,
  })
  const { data: all = [] } = useAllProducts()

  /** The catalog service knows only the English names, so a translated name is looked up here. */
  function translatedMatches(): Product[] {
    const wanted = plain(q.trim())
    if (lang === 'en' || !wanted) return []
    return all.filter(
      (product) =>
        [product.name, product.description ?? ''].some((text) => plain(say(text)).includes(wanted)) &&
        (!category || product.category === category) &&
        (!max || product.price <= Number(max)) &&
        (!inStock || product.stock > 0),
    )
  }
  const products = found && [...new Map([...translatedMatches(), ...found].map((product) => [product.id, product])).values()]
  if (products && SORTS[sort]) products.sort(SORTS[sort])

  /** Changes one filter in the address. An empty value removes the filter. */
  function change(name: string, value: string) {
    const next = new URLSearchParams(address)
    if (value) next.set(name, value)
    else next.delete(name)
    setAddress(next, { replace: true })
  }

  const heading = q ? t.shop.results(q) : category ? say(category) : t.header.allProducts
  return (
    <>
      <Title>{heading}</Title>
      <div className="shop-head" data-shelf={category || undefined}>
        <div className="width">
          <h1>{heading}</h1>
          {products && <p role="status">{t.common.products(products.length)}</p>}
        </div>
      </div>
      <section className="width">
        <div className="filters">
          <label>
            {t.shop.shelf}
            <select value={category} onChange={(event) => change('category', event.target.value)}>
              <option value="">{t.common.all}</option>
              {SHELF_ORDER.map((name) => (
                <option key={name} value={name}>
                  {say(name)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.shop.price}
            <select value={max} onChange={(event) => change('max', event.target.value)}>
              <option value="">{t.shop.anyPrice}</option>
              {PRICES.map((price) => (
                <option key={price} value={price}>
                  {t.shop.upTo(lira(price))}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.shop.sort}
            <select value={sort} onChange={(event) => change('sort', event.target.value)}>
              <option value="">{t.shop.best}</option>
              <option value="cheap">{t.shop.cheap}</option>
              <option value="expensive">{t.shop.expensive}</option>
              <option value="rated">{t.shop.rated}</option>
            </select>
          </label>
          <label className="filters__check">
            <input type="checkbox" checked={inStock} onChange={(event) => change('stock', event.target.checked ? '1' : '')} />
            {t.shop.inStock}
          </label>
          {address.size > 0 && <Link to="/shop">{t.shop.clear}</Link>}
        </div>

        {error ? (
          <Status error={error} retry={refetch} />
        ) : !products ? (
          <Status />
        ) : products.length === 0 ? (
          <div className="empty">
            <h2>{t.shop.nothing}</h2>
            <p>{t.shop.nothingText}</p>
            <Link className="button" to="/shop">
              {t.shop.showAll}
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
    </>
  )
}
