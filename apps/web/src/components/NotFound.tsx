import { Link } from 'react-router'
import { useLang } from '../hooks/useLang'
import { Title } from './Title'

export function NotFound({ what }: { what: 'page' | 'product' | 'order' }) {
  const { t } = useLang()
  return (
    <section className="page empty">
      <Title>{t.notFound[what]}</Title>
      <h1>{t.notFound[what]}</h1>
      <p>{t.notFound.text}</p>
      <Link className="button" to="/shop">
        {t.home.see}
      </Link>
    </section>
  )
}
