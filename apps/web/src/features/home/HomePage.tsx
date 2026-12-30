import { useAllProducts } from '../../hooks/useProducts'
import { toShelves } from '../../lib/shelves'
import { AfterYouOrder } from './AfterYouOrder'
import { BicycleBreak } from './BicycleBreak'
import { GoodToKnow } from './GoodToKnow'
import { MoveInList } from './MoveInList'
import { Questions } from './Questions'
import { RoomSets } from './RoomSets'
import { ShelfBrowser } from './ShelfBrowser'
import { ShelfCards } from './ShelfCards'
import { SmallChange } from './SmallChange'
import { Voices } from './Voices'
import './home.css'

export function HomePage() {
  const { data: products, isPending, isError, refetch } = useAllProducts()

  return (
    <>
        {products ? (
          <>
            <MoveInList shelves={toShelves(products)} />
            <ShelfCards products={products} />
            <GoodToKnow products={products} />
            <RoomSets products={products} />
            <BicycleBreak products={products} />
            <ShelfBrowser shelves={toShelves(products)} />
            <SmallChange products={products} />
            <AfterYouOrder />
            <Voices products={products} />
            <Questions />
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
    </>
  )
}
