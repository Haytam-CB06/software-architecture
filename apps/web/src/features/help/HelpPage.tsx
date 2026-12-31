import { Title } from '../../components/Title'
import { useLang } from '../../hooks/useLang'
import './help.css'

export function HelpPage() {
  const { t } = useLang()
  const steps = [
    [t.order.ordered, t.help.orderedText],
    [t.order.paid, t.help.paidText],
    [t.order.shipped, t.help.shippedText],
    [t.order.delivered, t.help.deliveredText],
  ]
  return (
    <div className="page help">
      <Title>{t.help.title}</Title>
      <h1>{t.help.title}</h1>
      <section aria-labelledby="steps-title">
        <h2 id="steps-title">{t.help.steps}</h2>
        <p>{t.help.stepsText}</p>
        <ol className="help__steps">
          {steps.map(([name, text]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section id="questions" aria-labelledby="questions-title">
        <h2 id="questions-title">{t.help.questions}</h2>
        {t.help.list.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
    </div>
  )
}
