import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { adminDeleteReview, adminListReviews } from '../../api/admin'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useAllProducts } from '../../hooks/useProducts'
import { date, shortName } from '../../lib/format'
import { pageParams, Pages, Problem, Search, Table, useAction } from './parts'

export function AdminReviews() {
  const { token } = useAuth()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const { data: products } = useAllProducts()
  const { data, error, refetch } = useQuery({
    queryKey: ['admin-reviews', q, page],
    queryFn: () => adminListReviews(token, { q, ...pageParams(page) }),
    placeholderData: (before) => before,
    staleTime: 0,
  })
  const remove = useAction((id: number) => adminDeleteReview(id, token), ['admin-reviews', 'reviews', 'product', 'products'])
  if (error) return <Status error={error} retry={refetch} />
  if (!data) return <Status />

  return (
    <>
      <Search
        label="Find by writer or text"
        onSearch={(text) => {
          setQ(text)
          setPage(1)
        }}
      />
      <Problem error={remove.error} />
      <Table columns={['Product', 'Stars', 'Review', 'Written by', 'Date', 'Change']}>
        {data.items.map((review) => (
          <tr key={review.id}>
            <td>
              <Link to={`/product/${review.product_id}`}>
                {shortName(products?.find((product) => product.id === review.product_id)?.name ?? `Product ${review.product_id}`)}
              </Link>
            </td>
            <td>{review.rating}</td>
            <td className="wide">{review.comment}</td>
            <td>{review.author_name}</td>
            <td>{date(review.created_at)}</td>
            <td>
              <button
                type="button"
                className="link"
                onClick={() => window.confirm('Delete this review?') && remove.mutate(review.id)}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </Table>
      <Pages page={page} total={data.total} onChange={setPage} />
    </>
  )
}
