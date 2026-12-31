import { Basket, Gear, MagnifyingGlass, User } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useLang } from '../hooks/useLang'
import { shelfPath } from '../lib/shelves'
import { SHELF_ORDER, SHOP } from '../shop'
import { LanguagePicker } from './LanguagePicker'

export function Header() {
  const { user } = useAuth()
  const { count } = useCart()
  const { t, say } = useLang()
  const [text, setText] = useState('')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [address] = useSearchParams()
  const shelf = pathname === '/shop' ? (address.get('category') ?? '') : null

  function search(event: FormEvent) {
    event.preventDefault()
    navigate(text.trim() ? `/shop?q=${encodeURIComponent(text.trim())}` : '/shop')
  }

  return (
    <header className="header">
      <a className="skip-link" href="#content">
        {t.header.skip}
      </a>
      <div className="header__bar">
        <div className="width header__inner">
          <Link className="wordmark" to="/">
            {SHOP.name}
          </Link>
          <form className="search" role="search" onSubmit={search}>
            <input
              type="search"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t.header.searchHint}
              aria-label={t.header.search}
            />
            <button type="submit" aria-label={t.header.search}>
              <MagnifyingGlass weight="bold" aria-hidden="true" />
            </button>
          </form>
          <nav className="header__links" aria-label={t.header.yours}>
            <LanguagePicker />
            {user?.role === 'admin' && (
              <Link to="/admin" aria-label={t.header.admin}>
                <Gear aria-hidden="true" />
                <span>{t.header.admin}</span>
              </Link>
            )}
            <Link to={user ? '/account' : '/sign-in'} aria-label={user ? t.account.nav : t.header.signIn}>
              <User aria-hidden="true" />
              <span>{user ? user.name.split(' ')[0] : t.header.signIn}</span>
            </Link>
            <Link to="/basket" aria-label={t.header.basketCount(count)}>
              <Basket aria-hidden="true" />
              <span>{t.header.basket}</span>
              {count > 0 && <b className="count">{count}</b>}
            </Link>
          </nav>
        </div>
      </div>
      <nav className="header__shelves" aria-label={t.header.shelves}>
        <div className="width">
          <Link to="/shop" aria-current={shelf === '' ? 'page' : undefined}>
            {t.header.allProducts}
          </Link>
          {SHELF_ORDER.map((name) => (
            <Link key={name} to={shelfPath(name)} aria-current={shelf === name ? 'page' : undefined}>
              {say(name)}
            </Link>
          ))}
          <Link to="/help" aria-current={pathname === '/help' ? 'page' : undefined}>
            {t.header.help}
          </Link>
        </div>
      </nav>
    </header>
  )
}
