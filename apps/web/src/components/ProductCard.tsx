import { Check, Plus } from '@phosphor-icons/react'
import { Link } from 'react-router'
import type { Product } from '../api/products'
import { useCart } from '../hooks/useCart'
import { useLang } from '../hooks/useLang'
import { PriceTag } from './PriceTag'
import { ProductPhoto } from './ProductPhoto'
import { Stars } from './Stars'

export function ProductCard({ product }: { product: Product }) {
  const { items, addToCart } = useCart()
  const { t, say } = useLang()
  const inBasket = items.find((item) => item.product.id === product.id)?.quantity ?? 0
  const soldOut = product.stock === 0
  const name = say(product.name)

  return (
    <article className="product" data-shelf={product.category}>
      <div className="product__picture">
        <ProductPhoto product={product} />
      </div>
      <div className="product__text">
        <h3>
          <Link to={`/product/${product.id}`}>{name}</Link>
        </h3>
        {Boolean(product.rating_count) && <Stars value={product.rating_avg ?? 0} count={product.rating_count} />}
        <PriceTag amount={product.price} />
      </div>
      <button
        type="button"
        className={inBasket ? 'product__add is-in' : 'product__add'}
        disabled={soldOut || inBasket >= product.stock}
        onClick={() => addToCart(product)}
        aria-label={inBasket ? `${t.product.addNamed(name)}, ${t.product.inBasket(inBasket)}` : t.product.addNamed(name)}
      >
        {soldOut ? (
          t.product.soldOut
        ) : inBasket ? (
          <>
            <Check weight="bold" /> {t.product.inBasket(inBasket)}
          </>
        ) : (
          <>
            <Plus weight="bold" /> {t.product.add}
          </>
        )}
      </button>
    </article>
  )
}
