import { Minus, Plus } from '@phosphor-icons/react'

interface Props {
  value: number
  max: number
  name: string
  onChange: (value: number) => void
}

export function Quantity({ value, max, name, onChange }: Props) {
  return (
    <div className="quantity" role="group" aria-label={`How many: ${name}`}>
      <button type="button" aria-label="One less" disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus weight="bold" />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus weight="bold" />
      </button>
    </div>
  )
}
