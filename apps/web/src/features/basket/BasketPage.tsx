import { Trash } from '@phosphor-icons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { createOrder } from '../../api/orders'
import { Problem } from '../../components/Problem'
import { ProductPhoto } from '../../components/ProductPhoto'
import { Quantity } from '../../components/Quantity'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { useLang } from '../../hooks/useLang'
import { useAllProducts } from '../../hooks/useProducts'
import './basket.css'

export function BasketPage() {
  const { t, say, lira, line } = useLang()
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
      <section className="page empty">
        <Title>{t.basket.title}</Title>
        <h1>{t.basket.empty}</h1>
        <p>{t.basket.emptyText}</p>
        <div className="buttons">
          <Link className="button" to="/shop">
            {t.home.see}
          </Link>
          <Link className="button button--quiet" to="/#move-in">
            {t.home.list}
          </Link>
        </div>
      </section>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    order.mutate()
  }

  return (
    <section className="page basket">
      <Title>{t.basket.title}</Title>
      <h1>{t.basket.title}</h1>
      <ul className="basket__lines">
        {lines.map(({ product, quantity, gone, tooMany }) => (
          <li key={product.id} data-shelf={product.category}>
            <Link className="basket__photo" to={`/product/${product.id}`} aria-hidden="true" tabIndex={-1}>
              <ProductPhoto product={product} />
            </Link>
            <div className="basket__name">
              <Link to={`/product/${product.id}`}>{say(product.name)}</Link>
              <p>{t.basket.each(lira(product.price))}</p>
              {gone && <p className="problem">{t.basket.gone}</p>}
              {tooMany && (
                <p className="problem">{product.stock === 0 ? t.product.soldOut : t.product.left(product.stock)}</p>
              )}
            </div>
            <Quantity
              value={quantity}
              max={product.stock}
              name={say(product.name)}
              onChange={(value) => cart.setQuantity(product.id, value)}
            />
            <strong className="basket__sum">{lira(product.price * quantity)}</strong>
            <button
              type="button"
              className="basket__remove"
              aria-label={t.basket.removeNamed(say(product.name))}
              onClick={() => cart.removeFromCart(product.id)}
            >
              <Trash aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <form className="panel form" onSubmit={submit}>
        <h2>{t.basket.summary}</h2>
        <p className="basket__total">
          <span>
            {line(t.basket.total, t.common.things(cart.count))}
          </span>
          <strong>{lira(total)}</strong>
        </p>
        {user ? (
          <>
            <label>
              {t.basket.address}
              <textarea
                required
                rows={3}
                maxLength={500}
                dir="auto"
                autoComplete="street-address"
                placeholder={t.basket.addressHint}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
            </label>
            <label>
              {t.basket.code}
              <input value={code} maxLength={32} autoCapitalize="characters" onChange={(event) => setCode(event.target.value)} />
            </label>
            <Problem error={order.error} />
            <button type="submit" className="button" disabled={blocked || order.isPending}>
              {order.isPending ? t.basket.placing : t.basket.place}
            </button>
            <p className="hint">{t.basket.hint}</p>
          </>
        ) : (
          <>
            <Link className="button" to="/sign-in?next=/basket">
              {t.basket.signIn}
            </Link>
            <p className="hint">{t.basket.signInHint}</p>
          </>
        )}
      </form>
    </section>
  )
}
