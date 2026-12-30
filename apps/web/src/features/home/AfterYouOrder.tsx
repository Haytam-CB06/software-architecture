/** The same four steps as on the page of an order. */
const STEPS = [
  { name: 'Ordered', text: 'Write your dorm and room number, and a promo code if you have one. We put your things aside.' },
  { name: 'Paid', text: 'You see the final price first. In this project paying is one click and no money moves.' },
  { name: 'On the way', text: 'You get a tracking number, and a note under News in your account.' },
  { name: 'Delivered', text: 'Unpack, then tell the next student what was worth buying.' },
]

export function AfterYouOrder() {
  return (
    <section className="after" aria-labelledby="after-title">
      <div className="after__inner">
        <div className="home-intro">
          <h2 id="after-title">What happens after you order</h2>
          <p>Every order goes through four steps. You can see in your account which one yours has reached.</p>
        </div>
        <ol>
          {STEPS.map(({ name, text }) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
