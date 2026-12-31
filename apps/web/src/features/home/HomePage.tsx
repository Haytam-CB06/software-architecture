import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useLang } from '../../hooks/useLang'
import { useAllProducts } from '../../hooks/useProducts'
import { toShelves } from '../../lib/shelves'
import { BestRated } from './BestRated'
import { GoodToKnow } from './GoodToKnow'
import { Hero } from './Hero'
import { MoveInList } from './MoveInList'
import { ShelfCards } from './ShelfCards'
import './home.css'

export function HomePage() {
  const { t } = useLang()
  const { data: products, isError, refetch } = useAllProducts()
  const shelves = products && toShelves(products)
  const { hash } = useLocation()
  const loaded = Boolean(products)

  // A link like /#move-in points to a part that exists only after the products have loaded.
  useEffect(() => {
    if (loaded && hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [loaded, hash])

  return (
    <>
      <Title>{t.home.tab}</Title>
      <Hero />
      {shelves ? (
        <>
          <ShelfCards shelves={shelves} />
          <MoveInList shelves={shelves} />
          <BestRated products={products} />
          <GoodToKnow products={products} />
        </>
      ) : isError ? (
        <div className="status" role="alert">
          <h2>{t.home.failed}</h2>
          <p>{t.home.failedText}</p>
          <button type="button" className="button" onClick={() => refetch()}>
            {t.common.retry}
          </button>
        </div>
      ) : (
        <Status />
      )}
    </>
  )
}
