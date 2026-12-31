import { Minus, Plus } from '@phosphor-icons/react'
import { useLang } from '../hooks/useLang'

interface Props {
  value: number
  max: number
  name: string
  onChange: (value: number) => void
}

export function Quantity({ value, max, name, onChange }: Props) {
  const { t } = useLang()
  return (
    <div className="quantity" role="group" aria-label={t.product.howMany(name)}>
      <button type="button" aria-label={t.product.less} disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus weight="bold" />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label={t.product.more} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus weight="bold" />
      </button>
    </div>
  )
}
