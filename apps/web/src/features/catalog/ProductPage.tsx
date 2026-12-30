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
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useCart } from '../../hooks/useCart'
import { shelfPath } from '../../lib/shelves'
import { Reviews } from './Reviews'
import './catalog.css'

export function ProductPage() {
  const id = Number(useParams().id)
  // The key starts the page fresh for every product, so the quantity goes back to 1.
  return Number.isInteger(id) ? <ProductDetails key={id} id={id} /> : <NotFound what="product" />
}

function ProductDetails({ id }: { id: number }) {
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

  const inBasket = items.find((item) => item.product.id === id)?.quantity ?? 0
  const left = product.stock - inBasket

  function add() {
    addToCart(product!)
    setQuantity(id, inBasket + amount)
    setAmount(1)
  }

  return (
    <>
      <Title>{product.name}</Title>
      <section className="page item">
        <div className="item__photo">
          <ProductPhoto product={product} eager />
        </div>
        <div className="item__text">
          {product.category && <Link to={shelfPath(product.category)}>{product.category}</Link>}
          <h1>{product.name}</h1>
          <PriceTag amount={product.price} size="large" />
          <p>{product.description}</p>
          {product.stock === 0 ? (
            <p>
              <strong>Sold out.</strong> Save it, so you find it again.
            </p>
          ) : (
            <>
              <p className="item__stock">
                {product.stock <= 10 ? `Only ${product.stock} left` : 'In stock'}
                {inBasket > 0 && `, ${inBasket} in your basket`}
              </p>
              <div className="item__buy">
                <Quantity value={Math.min(amount, Math.max(left, 1))} max={left} name={product.name} onChange={setAmount} />
                <button type="button" className="button" disabled={left < 1} onClick={add}>
                  Add to basket
                </button>
              </div>
            </>
          )}
          <SaveButton product={product} />
        </div>
      </section>
      <Reviews product={product} />
      {related.length > 0 && (
        <section className="page" aria-labelledby="related-title">
          <h2 id="related-title">Goes with it</h2>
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
