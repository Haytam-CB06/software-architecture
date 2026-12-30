import { useState } from 'react'
import type { OrderAnalytics } from '../../api/admin'
import { lira } from '../../lib/format'

const DAY = 24 * 60 * 60 * 1000
const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Rounds up to 1, 2 or 5 times a power of ten, so the top line has an easy number. */
function niceTop(value: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(value, 1)))
  return [1, 2, 5, 10].map((step) => step * power).find((step) => step >= value) ?? value
}

export function DailyChart({ daily, days }: { daily: OrderAnalytics['daily']; days: number }) {
  const [pointed, setPointed] = useState<number | null>(null)
  const [now] = useState(() => Date.now())
  const byDay = new Map(daily.map((row) => [row.day, row]))
  // The service sends only days with orders. Empty days are added here, so the gaps are visible.
  const bars = Array.from({ length: days }, (_, index) => {
    const day = new Date(now - (days - 1 - index) * DAY).toISOString().slice(0, 10)
    return byDay.get(day) ?? { day, orders: 0, revenue: 0 }
  })
  const top = niceTop(Math.max(...bars.map((bar) => bar.revenue)))
  const shown = pointed === null ? null : bars[pointed]
  const name = (day: string) => shortDay.format(new Date(day))

  return (
    <figure className="chart">
      <p className="chart__value" aria-hidden="true">
        {shown ? (
          <>
            <strong>{lira(shown.revenue)}</strong> {name(shown.day)}, {shown.orders} {shown.orders === 1 ? 'order' : 'orders'}
          </>
        ) : (
          'Point at a bar to see that day.'
        )}
      </p>
      <div className="chart__plot" aria-hidden="true" onMouseLeave={() => setPointed(null)}>
        {[1, 0.5].map((part) => (
          <span key={part} className="chart__line" style={{ bottom: `${part * 100}%` }}>
            {lira(top * part)}
          </span>
        ))}
        {bars.map((bar, index) => (
          <span
            key={bar.day}
            className={index === pointed ? 'chart__day is-pointed' : 'chart__day'}
            onMouseEnter={() => setPointed(index)}
            onClick={() => setPointed(index)}
          >
            <i style={{ height: `${(bar.revenue / top) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className="chart__days" aria-hidden="true">
        <span>{name(bars[0].day)}</span>
        <span>{name(bars[Math.floor(days / 2)].day)}</span>
        <span>{name(bars[days - 1].day)}</span>
      </div>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Orders</th>
              <th scope="col">Ordered</th>
            </tr>
          </thead>
          <tbody>
            {bars.filter((bar) => bar.orders > 0).map((bar) => (
              <tr key={bar.day}>
                <td>{name(bar.day)}</td>
                <td>{bar.orders}</td>
                <td>{lira(bar.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
