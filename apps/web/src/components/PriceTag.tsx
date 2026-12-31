import { useLang } from '../hooks/useLang'

export function PriceTag({ amount, large = false }: { amount: number; large?: boolean }) {
  const { lira } = useLang()
  return <strong className={large ? 'price price--large' : 'price'}>{lira(amount)}</strong>
}
