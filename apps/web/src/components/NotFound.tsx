import { Link } from 'react-router'
import { Title } from './Title'

export function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <section className="page page--short">
      <Title>Not found</Title>
      <h1>This {what} is not here.</h1>
      <p>It may have been removed, or the address has a typing mistake.</p>
      <Link className="button" to="/shop">
        See all products
      </Link>
    </section>
  )
}
