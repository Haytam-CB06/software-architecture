import { useLang } from '../hooks/useLang'

/** The status of an order. The further the order is, the greener the badge. */
export function StatusBadge({ status }: { status: string }) {
  const { t } = useLang()
  return <span className={`badge badge--${status.toLowerCase()}`}>{t.order.status[status] ?? status}</span>
}
