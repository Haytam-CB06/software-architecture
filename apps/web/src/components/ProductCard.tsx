import { Check, Plus } from '@phosphor-icons/react'
import { Link } from 'react-router'
import type { Product } from '../api/products'
import { useCart } from '../hooks/useCart'
import { PriceTag } from './PriceTag'
import { ProductPhoto } from './ProductPhoto'

interface Props {
  product: Product
  large?: boolean
  /** Shows the description under the name. */
  described?: boolean
}

export function ProductCard({ product, large = false, described = large }: Props) {
  const { items, addToCart } = useCart()
  const inBasket = items.find((item) => item.product.id === product.id)?.quantity ?? 0
  const soldOut = product.stock === 0

  return (
    <article className={large ? 'product product--large' : 'product'}>
      <div className="product__picture">
        <ProductPhoto product={product} />
        <PriceTag amount={product.price} size={large ? 'large' : 'small'} />
      </div>
      <div className="product__text">
        <h3>
          <Link to={`/product/${product.id}`}>{product.name}</Link>
        </h3>
        {described && <p>{product.description}</p>}
      </div>
      <button
        type="button"
        className="product__add"
        disabled={soldOut || inBasket >= product.stock}
        onClick={() => addToCart(product)}
        aria-label={`Add ${product.name} to basket${inBasket ? `, ${inBasket} already in it` : ''}`}
      >
        {soldOut ? 'Sold out' : inBasket ? <><Check weight="bold" /> {inBasket}</> : <Plus weight="bold" />}
      </button>
    </article>
  )
}
