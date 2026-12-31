import { Link } from 'react-router'
import { SHOP } from '../../shop'

const QUESTIONS = [
  {
    question: 'Do I need an account?',
    answer: 'Not for looking around or filling the basket. You need one to place an order, so that you can follow it.',
  },
  {
    question: 'How do I pay?',
    answer: 'With one click. The payment is pretend: nobody asks for a card and no money moves.',
  },
  {
    question: 'Can I cancel an order?',
    answer: 'Yes, until you pay. Open the order in your account and cancel it there.',
  },
  {
    question: 'What if somebody buys the last one before me?',
    answer: 'We check the stock when you place the order. If something is gone, the basket shows you which line to change.',
  },
  {
    question: 'Is there a discount for a first order?',
    answer: 'Yes. Type WELCOME10 in the basket for 10% off. STUDY15 takes 15% off everything on the Study shelf.',
  },
  {
    question: 'Is this a real shop?',
    answer: `No. ${SHOP.name} is a student project for ${SHOP.course}. The prices are examples and nothing gets delivered.`,
  },
]

export function Questions() {
  return (
    <section className="home-section questions" aria-labelledby="questions-title">
      <div>
        <h2 id="questions-title">Questions before you start</h2>
        <p>
          Still not sure what to bring? Look at <Link to="/shop">all products</Link> and save the ones you like for
          later.
        </p>
      </div>
      <div>
        {QUESTIONS.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
