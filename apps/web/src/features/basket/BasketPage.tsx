import { X } from '@phosphor-icons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorText } from '../../api/client'
import { createOrder } from '../../api/orders'
import { ProductPhoto } from '../../components/ProductPhoto'
import { Quantity } from '../../components/Quantity'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { useAllProducts } from '../../hooks/useProducts'
import { lira, things } from '../../lib/format'
import './basket.css'

export function BasketPage() {
  const { user, token } = useAuth()
  const cart = useCart()
  const { data: current } = useAllProducts()
  const navigate = useNavigate()
  const queries = useQueryClient()
  const [address, setAddress] = useState('')
  const [code, setCode] = useState('')

  // The basket is saved on this device and may be days old, so prices and stock come from the catalog.
  const lines = cart.items.map((item) => {
    const product = current?.find((p) => p.id === item.product.id) ?? item.product
    const gone = Boolean(current) && !current!.some((p) => p.id === item.product.id)
    return { product, quantity: item.quantity, gone, tooMany: !gone && item.quantity > product.stock }
  })
  const total = lines.reduce((sum, line) => sum + (line.gone ? 0 : line.product.price * line.quantity), 0)
  const blocked = lines.some((line) => line.gone || line.tooMany)

  const order = useMutation({
    mutationFn: () => createOrder(user!.orderUserId!, cart.items, token, code, address),
    onSuccess: (saved) => {
      cart.clearCart()
      queries.invalidateQueries({ queryKey: ['orders'] })
      queries.invalidateQueries({ queryKey: ['products'] })
      navigate(`/account/orders/${saved.id}`)
    },
    onError: () => queries.invalidateQueries({ queryKey: ['products'] }),
  })

  if (lines.length === 0) {
    return (
      <section className="page page--short">
        <Title>Basket</Title>
        <h1>Your basket is empty.</h1>
        <p>The move-in list on the first page is a quick way to fill it.</p>
        <Link className="button" to="/">
          Open the list
        </Link>
      </section>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    order.mutate()
  }

  return (
    <section className="page basket">
      <Title>Basket</Title>
      <h1>Basket</h1>
      <ul className="basket__lines">
        {lines.map(({ product, quantity, gone, tooMany }) => (
          <li key={product.id}>
            <Link className="basket__photo" to={`/product/${product.id}`} aria-hidden="true" tabIndex={-1}>
              <ProductPhoto product={product} />
            </Link>
            <div className="basket__name">
              <Link to={`/product/${product.id}`}>{product.name}</Link>
              <p>{lira(product.price)} each</p>
              {gone && <p className="problem">No longer for sale. Remove it to order the rest.</p>}
              {tooMany && (
                <p className="problem">{product.stock === 0 ? 'Sold out.' : `Only ${product.stock} left.`}</p>
              )}
            </div>
            <Quantity
              value={quantity}
              max={product.stock}
              name={product.name}
              onChange={(value) => cart.setQuantity(product.id, value)}
            />
            <strong className="basket__sum">{lira(product.price * quantity)}</strong>
            <button
              type="button"
              className="basket__remove"
              aria-label={`Remove ${product.name}`}
              onClick={() => cart.removeFromCart(product.id)}
            >
              <X weight="bold" />
            </button>
          </li>
        ))}
      </ul>

      <form className="basket__order form" onSubmit={submit}>
        <p className="basket__total">
          <strong>{lira(total)}</strong> for {things(cart.count)}
        </p>
        {user ? (
          <>
            <label>
              Delivery address
              <textarea
                required
                rows={3}
                maxLength={500}
                autoComplete="street-address"
                placeholder="Dorm, room, street"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
            </label>
            <label>
              Promo code, if you have one
              <input value={code} maxLength={32} autoCapitalize="characters" onChange={(event) => setCode(event.target.value)} />
            </label>
            {order.error && (
              <p className="problem" role="alert">
                {errorText(order.error)}
              </p>
            )}
            <button type="submit" className="button" disabled={blocked || order.isPending}>
              {order.isPending ? 'Placing your order…' : 'Place order'}
            </button>
            <p className="hint">You see the final price with your discount before you pay.</p>
          </>
        ) : (
          <>
            <Link className="button" to="/sign-in?next=/basket">
              Sign in to order
            </Link>
            <p className="hint">Your basket stays as it is.</p>
          </>
        )}
      </form>
    </section>
  )
}
