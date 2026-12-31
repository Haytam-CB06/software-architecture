import { Link } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useLang } from '../hooks/useLang'
import { shelfPath } from '../lib/shelves'
import { SHELF_ORDER, SHOP } from '../shop'

export function Footer() {
  const { user } = useAuth()
  const { t, say, locale } = useLang()
  const names = new Intl.ListFormat(locale).format(SHOP.team)

  return (
    <footer className="footer">
      <div className="width footer__columns">
        <div>
          <Link className="wordmark" to="/">
            {SHOP.name}
          </Link>
          <p>{t.footer.about}</p>
        </div>
        <nav className="footer__shop" aria-labelledby="footer-shop">
          <h2 id="footer-shop">{t.footer.shop}</h2>
          <Link to="/shop">{t.header.allProducts}</Link>
          {SHELF_ORDER.map((name) => (
            <Link key={name} to={shelfPath(name)}>
              {say(name)}
            </Link>
          ))}
        </nav>
        <nav aria-labelledby="footer-account">
          <h2 id="footer-account">{t.footer.account}</h2>
          {user ? (
            <>
              <Link to="/account/orders">{t.footer.orders}</Link>
              <Link to="/account/saved">{t.footer.saved}</Link>
              <Link to="/account/details">{t.account.details}</Link>
            </>
          ) : (
            <>
              <Link to="/sign-in">{t.header.signIn}</Link>
              <Link to="/register">{t.footer.register}</Link>
            </>
          )}
          <Link to="/basket">{t.header.basket}</Link>
        </nav>
        <nav aria-labelledby="footer-help">
          <h2 id="footer-help">{t.footer.help}</h2>
          <Link to="/help">{t.footer.ordering}</Link>
          <Link to="/help#questions">{t.footer.questions}</Link>
        </nav>
      </div>
      <div className="footer__end">
        <div className="width">
          <p>
            {t.footer.project(SHOP.course)} {t.footer.pretend}
          </p>
          <p>{t.footer.team(names)}</p>
        </div>
      </div>
    </footer>
  )
}
