import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { createProductReview, fetchProductReviews, markReviewHelpful, type Product } from '../../api/products'
import { Problem } from '../../components/Problem'
import { Stars } from '../../components/Stars'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'

export function Reviews({ product }: { product: Product }) {
  const { t, date, rating, line } = useLang()
  const queries = useQueryClient()
  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', product.id],
    queryFn: () => fetchProductReviews(product.id, { sort: 'newest', limit: 50 }),
  })
  const refresh = () =>
    Promise.all([
      queries.invalidateQueries({ queryKey: ['reviews', product.id] }),
      queries.invalidateQueries({ queryKey: ['product', product.id] }),
    ])
  const helpful = useMutation({
    mutationFn: (reviewId: number) => markReviewHelpful(product.id, reviewId),
    onSuccess: refresh,
  })

  return (
    <section className="width section reviews" id="reviews" aria-labelledby="reviews-title">
      <div>
        <h2 id="reviews-title">{t.reviews.title}</h2>
        <p>
          {product.rating_count
            ? line(t.common.stars(rating(product.rating_avg ?? 0)), t.reviews.from(product.rating_count))
            : t.reviews.none}
        </p>
        <ReviewForm product={product} onSaved={refresh} />
      </div>
      <ul>
        {reviews.map((review) => (
          <li key={review.id}>
            <p className="reviews__head">
              <strong>
                <bdi>{review.author_name}</bdi>
              </strong>
              <Stars value={review.rating} />
              <span>{date(review.created_at)}</span>
              {review.verified_purchase && <span className="badge badge--paid">{t.reviews.bought}</span>}
            </p>
            {/* Reviews stay in the language they were written in. */}
            {review.comment && (
              <p>
                <bdi>{review.comment}</bdi>
              </p>
            )}
            <button
              type="button"
              className="link"
              disabled={review.has_voted || helpful.isPending}
              onClick={() => helpful.mutate(review.id)}
            >
              {review.has_voted ? t.reviews.voted : t.reviews.helpful}
              {review.helpful_votes ? ` (${review.helpful_votes})` : ''}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ReviewForm({ product, onSaved }: { product: Product; onSaved: () => Promise<unknown> }) {
  const { t } = useLang()
  const { user, token } = useAuth()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const send = useMutation({
    mutationFn: () => createProductReview(product.id, { rating, comment }, token),
    onSuccess: async () => {
      setComment('')
      await onSaved()
    },
  })

  if (!user) {
    return (
      <Link className="button button--quiet" to={`/sign-in?next=/product/${product.id}`}>
        {t.reviews.signIn}
      </Link>
    )
  }
  if (send.isSuccess) return <p role="status">{t.reviews.thanks}</p>

  function submit(event: FormEvent) {
    event.preventDefault()
    send.mutate()
  }
  return (
    <form className="form" onSubmit={submit}>
      <label>
        {t.reviews.rating}
        <select value={rating} onChange={(event) => setRating(Number(event.target.value))}>
          {[5, 4, 3, 2, 1].map((stars) => (
            <option key={stars} value={stars}>
              {t.reviews.ratings[stars]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t.reviews.comment}
        <textarea
          required
          rows={3}
          maxLength={1000}
          dir="auto"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </label>
      <Problem error={send.error} />
      <button type="submit" className="button" disabled={send.isPending}>
        {t.reviews.send}
      </button>
    </form>
  )
}
