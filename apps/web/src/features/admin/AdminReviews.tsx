import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { adminDeleteReview, adminListReviews } from '../../api/admin'
import { Problem } from '../../components/Problem'
import { Stars } from '../../components/Stars'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { useAllProducts } from '../../hooks/useProducts'
import { ConfirmButton, pageParams, Pages, Search, Table, useAction } from './parts'

export function AdminReviews() {
  const { t, sayShort, date } = useLang()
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
        label={t.admin.findReview}
        onSearch={(text) => {
          setQ(text)
          setPage(1)
        }}
      />
      <Problem error={remove.error} />
      <Table columns={[t.admin.product, t.admin.stars, t.admin.review, t.admin.writer, t.admin.date, t.admin.change]}>
        {data.items.map((review) => (
          <tr key={review.id}>
            <td>
              <Link to={`/product/${review.product_id}`}>
                {sayShort(products?.find((product) => product.id === review.product_id)?.name ?? `${t.admin.product} ${review.product_id}`)}
              </Link>
            </td>
            <td>
              <Stars value={review.rating} />
            </td>
            <td className="wide">
              <bdi>{review.comment}</bdi>
            </td>
            <td>
              <bdi>{review.author_name}</bdi>
            </td>
            <td>{date(review.created_at)}</td>
            <td>
              <ConfirmButton label={t.common.delete} onYes={() => remove.mutate(review.id)} />
            </td>
          </tr>
        ))}
      </Table>
      <Pages page={page} total={data.total} onChange={setPage} />
    </>
  )
}
