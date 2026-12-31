import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { fetchProduct, fetchRecommendations } from '../../api/products'
import { NotFound } from '../../components/NotFound'
import { PriceTag } from '../../components/PriceTag'
import { ProductCard } from '../../components/ProductCard'
import { ProductPhoto } from '../../components/ProductPhoto'
import { Quantity } from '../../components/Quantity'
import { SaveButton } from '../../components/SaveButton'
import { Stars } from '../../components/Stars'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useCart } from '../../hooks/useCart'
import { useLang } from '../../hooks/useLang'
import { shelfPath } from '../../lib/shelves'
import { Reviews } from './Reviews'
import './catalog.css'

export function ProductPage() {
  const id = Number(useParams().id)
  // The key starts the page fresh for every product, so the quantity goes back to 1.
  return Number.isInteger(id) ? <ProductDetails key={id} id={id} /> : <NotFound what="product" />
}

function ProductDetails({ id }: { id: number }) {
  const { t, say } = useLang()
  const { data: product, error, refetch } = useQuery({ queryKey: ['product', id], queryFn: () => fetchProduct(id) })
  const { data: related = [] } = useQuery({
    queryKey: ['related', id],
    queryFn: () => fetchRecommendations({ product_id: id, limit: 4 }),
  })
  const { items, addToCart, setQuantity } = useCart()
  const [amount, setAmount] = useState(1)

  if (isAxiosError(error) && error.response?.status === 404) return <NotFound what="product" />
  if (error) return <Status error={error} retry={refetch} />
  if (!product) return <Status />

  const name = say(product.name)
  const inBasket = items.find((item) => item.product.id === id)?.quantity ?? 0
  const left = product.stock - inBasket

  function add() {
    addToCart(product!)
    setQuantity(id, inBasket + amount)
    setAmount(1)
  }

  return (
    <>
      <Title>{name}</Title>
      <section className="page item" data-shelf={product.category}>
        <div className="item__photo">
          <ProductPhoto product={product} eager />
        </div>
        <div className="item__text">
          {product.category && <Link to={shelfPath(product.category)}>{say(product.category)}</Link>}
          <h1>{name}</h1>
          {Boolean(product.rating_count) && (
            <a className="item__stars" href="#reviews">
              <Stars value={product.rating_avg ?? 0} count={product.rating_count} />
            </a>
          )}
          <PriceTag amount={product.price} large />
          {product.description && <p>{say(product.description)}</p>}
          {product.stock === 0 ? (
            <p>
              <span className="badge">{t.product.soldOut}</span> {t.product.soldOutText}
            </p>
          ) : (
            <>
              <p className="item__stock">
                <span className="badge badge--paid">{product.stock <= 10 ? t.product.left(product.stock) : t.product.inStock}</span>
                {inBasket > 0 && <Link to="/basket">{t.product.inBasket(inBasket)}</Link>}
              </p>
              <div className="item__buy">
                <Quantity value={Math.min(amount, Math.max(left, 1))} max={left} name={name} onChange={setAmount} />
                <button type="button" className="button" disabled={left < 1} onClick={add}>
                  {t.product.add}
                </button>
              </div>
            </>
          )}
          <SaveButton product={product} />
        </div>
      </section>
      <Reviews product={product} />
      {related.length > 0 && (
        <section className="width section" aria-labelledby="related-title">
          <h2 id="related-title">{t.product.related}</h2>
          <div className="product-grid">
            {related.map((other) => (
              <ProductCard key={other.id} product={other} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
