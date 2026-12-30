import type { Product } from '../../api/products'
import { ProductCard } from '../../components/ProductCard'
import { byPhoto } from '../../lib/shelves'

/** What is different about a room here, and the thing that solves it. */
const FACTS = [
  {
    photo: 'plug-adapter',
    title: 'The sockets are British.',
    text: 'Three square pins, like in the UK. A charger from most other countries needs an adapter.',
  },
  {
    photo: 'water-pump',
    title: 'Drinking water comes in big bottles.',
    text: '19 litres each. A small pump saves you from lifting one every time you want tea.',
  },
  {
    photo: 'heater',
    title: 'January is colder indoors than you expect.',
    text: 'Many rooms have no central heating, and tiled floors stay cold.',
  },
]

export function GoodToKnow({ products }: { products: Product[] }) {
  const facts = FACTS.flatMap((fact) => {
    const product = byPhoto(products, fact.photo)
    return product ? [{ ...fact, product }] : []
  })
  if (facts.length === 0) return null

  return (
    <section className="facts" aria-labelledby="facts-title">
      <div className="home-intro">
        <h2 id="facts-title">Good to know before you land</h2>
        <p>Three things about living here that surprise almost everybody, and what to pack against them.</p>
      </div>
      {facts.map(({ title, text, product }, index) => (
        <div key={title} className={index === 0 ? 'fact fact--lead' : 'fact'}>
          <div className="fact__text">
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
          <ProductCard product={product} large={index === 0} described={false} />
        </div>
      ))}
    </section>
  )
}
