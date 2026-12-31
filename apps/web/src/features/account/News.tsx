import { useEffect } from 'react'
import { Link } from 'react-router'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useLang } from '../../hooks/useLang'
import { useNews } from '../../hooks/useNews'

export function News() {
  const { t, dateTime, line } = useLang()
  const { news, loading, markSeen } = useNews()
  // Opening this page counts as reading it.
  useEffect(() => markSeen())
  if (loading) return <Status />
  return (
    <>
      <Title>{t.account.news}</Title>
      <h1>{t.account.newsTitle}</h1>
      {news.length === 0 ? (
        <p>{t.account.newsEmpty}</p>
      ) : (
        <ul className="rows">
          {news.map((item) => (
            <li key={item.id}>
              <Link to={`/account/orders/${item.orderId}`}>
                <span>
                  <strong>{t.account.newsText[item.step]}</strong>
                  <span className="hint">
                    {line(t.common.order(item.orderId), ...(item.trackingId ? [t.order.tracking(item.trackingId)] : []))}
                  </span>
                </span>
                <span className="hint">{dateTime(item.at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
