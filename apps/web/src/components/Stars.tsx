import { Star, StarHalf } from '@phosphor-icons/react'
import { useLang } from '../hooks/useLang'

/** Five stars for people who see them, one sentence for people who listen. */
export function Stars({ value, count }: { value: number; count?: number }) {
  const { t, rating } = useLang()
  return (
    <span className="stars">
      <span role="img" aria-label={t.common.stars(rating(value))}>
        {[1, 2, 3, 4, 5].map((step) =>
          value >= step - 0.75 && value < step - 0.25 ? (
            <StarHalf key={step} weight="fill" />
          ) : (
            <Star key={step} weight={value >= step - 0.25 ? 'fill' : 'regular'} />
          ),
        )}
      </span>
      {count !== undefined && <span className="stars__count">({count})</span>}
    </span>
  )
}
