import { Link } from 'react-router'
import { useLang } from '../../hooks/useLang'
import { SHOP } from '../../shop'

/** Things from the shop, standing on a shelf. The height is their size next to each other, in percent. */
const ON_THE_SHELF = [
  ['bedside-lamp', 100],
  ['towels', 45],
  ['suitcase', 72],
  ['kettle', 50],
] as const

export function Hero() {
  const { t } = useLang()
  return (
    <section className="hero">
      <div className="width hero__inner">
        <div className="hero__text">
          <h1>{t.home.title}</h1>
          <p>{t.home.text}</p>
          <div className="hero__buttons">
            <Link className="button" to="/shop">
              {t.home.see}
            </Link>
            <a className="button button--quiet" href="#move-in">
              {t.home.list}
            </a>
          </div>
          <p className="hero__promo">{t.home.promo(SHOP.welcomeCode)}</p>
        </div>
        <div className="hero__shelf" aria-hidden="true">
          {ON_THE_SHELF.map(([photo, height]) => (
            <img key={photo} src={`/products/${photo}.webp`} alt="" style={{ height: `${height}%` }} />
          ))}
        </div>
      </div>
    </section>
  )
}
