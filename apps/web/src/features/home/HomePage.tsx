import { Footer } from '../../components/Footer'
import { Header } from '../../components/Header'
import { useAllProducts } from '../../hooks/useProducts'
import { toShelves } from '../../lib/shelves'
import { BicycleBreak } from './BicycleBreak'
import { GoodToKnow } from './GoodToKnow'
import { MoveInList } from './MoveInList'
import { ShelfBrowser } from './ShelfBrowser'
import { SmallChange } from './SmallChange'
import { Voices } from './Voices'
import './home.css'

export function HomePage() {
  const { data: products, isPending, isError, refetch } = useAllProducts()

  return (
    <>
      <Header />
      <main id="content">
        {products ? (
          <>
            <MoveInList shelves={toShelves(products)} />
            <GoodToKnow products={products} />
            <BicycleBreak products={products} />
            <ShelfBrowser shelves={toShelves(products)} />
            <SmallChange products={products} />
            <Voices products={products} />
          </>
        ) : (
          <div className="home-wait" role={isError ? 'alert' : 'status'}>
            {isPending && <p>Opening the shop…</p>}
            {isError && (
              <>
                <h1>The shelves did not load.</h1>
                <p>The product service is not answering. Your basket is safe.</p>
                <button type="button" className="button" onClick={() => refetch()}>
                  Try again
                </button>
              </>
            )}
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}
