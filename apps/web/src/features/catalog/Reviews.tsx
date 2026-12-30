import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { errorText } from '../../api/client'
import { createProductReview, fetchProductReviews, markReviewHelpful, type Product } from '../../api/products'
import { useAuth } from '../../hooks/useAuth'
import { useMyOrders } from '../../hooks/useOrders'
import { date } from '../../lib/format'

export function Reviews({ product }: { product: Product }) {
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
    <section className="page reviews" aria-labelledby="reviews-title">
      <div>
        <h2 id="reviews-title">Reviews</h2>
        <p>
          {product.rating_count
            ? `${product.rating_avg?.toFixed(1)} out of 5, from ${product.rating_count} ${product.rating_count === 1 ? 'person' : 'people'}`
            : 'Nobody has written about this yet.'}
        </p>
        <ReviewForm product={product} onSaved={refresh} />
      </div>
      <ul>
        {reviews.map((review) => (
          <li key={review.id}>
            <p className="reviews__head">
              <strong>{review.author_name}</strong> {review.rating} out of 5, {date(review.created_at)}
              {review.verified_purchase && ', bought it here'}
            </p>
            {review.comment && <p>{review.comment}</p>}
            <button
              type="button"
              className="link"
              disabled={review.has_voted || helpful.isPending}
              onClick={() => helpful.mutate(review.id)}
            >
              {review.has_voted ? 'You found this helpful' : 'Helpful'}
              {review.helpful_votes ? ` (${review.helpful_votes})` : ''}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ReviewForm({ product, onSaved }: { product: Product; onSaved: () => Promise<unknown> }) {
  const { user } = useAuth()
  const { data: orders = [] } = useMyOrders()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const send = useMutation({
    mutationFn: () =>
      createProductReview(product.id, {
        author_name: user!.name,
        rating,
        comment,
        verified_purchase: orders.some((order) => order.paidAt && order.items.some((item) => item.productId === product.id)),
      }),
    onSuccess: async () => {
      setComment('')
      await onSaved()
    },
  })

  if (!user) {
    return (
      <p>
        <Link to={`/sign-in?next=/product/${product.id}`}>Sign in</Link> to write a review.
      </p>
    )
  }
  if (send.isSuccess) return <p role="status">Thank you, your review is online.</p>

  function submit(event: FormEvent) {
    event.preventDefault()
    send.mutate()
  }
  return (
    <form className="form" onSubmit={submit}>
      <label>
        Your rating
        <select value={rating} onChange={(event) => setRating(Number(event.target.value))}>
          <option value={5}>5, very good</option>
          <option value={4}>4, good</option>
          <option value={3}>3, okay</option>
          <option value={2}>2, not good</option>
          <option value={1}>1, bad</option>
        </select>
      </label>
      <label>
        What should others know?
        <textarea required rows={3} maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
      </label>
      {send.error && <p className="problem" role="alert">{errorText(send.error)}</p>}
      <button type="submit" className="button button--quiet" disabled={send.isPending}>
        Send review
      </button>
    </form>
  )
}
