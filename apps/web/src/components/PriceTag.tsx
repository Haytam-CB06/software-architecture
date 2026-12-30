import { lira } from '../lib/format'

/** The orange label. It is only ever used for a price, so a price is easy to spot. */
export function PriceTag({ amount, size = 'small' }: { amount: number; size?: 'small' | 'large' }) {
  return <span className={`price-tag price-tag--${size}`}>{lira(amount)}</span>
}
