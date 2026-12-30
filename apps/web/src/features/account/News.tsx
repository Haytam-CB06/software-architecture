import { useEffect } from 'react'
import { Link } from 'react-router'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useNews } from '../../hooks/useNews'
import { dateTime } from '../../lib/format'

export function News() {
  const { news, loading, markSeen } = useNews()
  // Opening this page counts as reading it.
  useEffect(() => markSeen())
  if (loading) return <Status />
  return (
    <>
      <Title>News</Title>
      <h1>News about your orders</h1>
      {news.length === 0 ? (
        <p>Nothing yet. You will see here when an order is paid, sent and delivered.</p>
      ) : (
        <ul className="rows">
          {news.map((item) => (
            <li key={item.id}>
              <Link to={`/account/orders/${item.orderId}`}>
                <strong>Order {item.orderId}</strong>
                <span className="rows__wide">{item.text}</span>
                <span>{dateTime(item.at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
