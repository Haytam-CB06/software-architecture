import { Basket, MagnifyingGlass, User } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { SHOP } from '../shop'

export function Header() {
  const { user } = useAuth()
  const { count } = useCart()
  const [text, setText] = useState('')
  const navigate = useNavigate()

  function search(event: FormEvent) {
    event.preventDefault()
    navigate(text.trim() ? `/shop?q=${encodeURIComponent(text.trim())}` : '/shop')
  }

  return (
    <header className="header">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <Link className="wordmark" to="/">
        {SHOP.name}
      </Link>
      <form className="search" role="search" onSubmit={search}>
        <MagnifyingGlass aria-hidden="true" />
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Kettle, plug, pillow"
          aria-label="Search products"
        />
      </form>
      <nav className="header__links" aria-label="Your things">
        {user?.role === 'admin' && (
          <Link to="/admin">
            <span>Admin</span>
          </Link>
        )}
        <Link to={user ? '/account' : '/sign-in'}>
          <User aria-hidden="true" />
          <span>{user ? user.name.split(' ')[0] : 'Sign in'}</span>
        </Link>
        <Link to="/basket" aria-label={`Basket, ${count} ${count === 1 ? 'item' : 'items'}`}>
          <Basket aria-hidden="true" />
          <span>Basket</span>
          {count > 0 && <b className="count">{count}</b>}
        </Link>
      </nav>
    </header>
  )
}
