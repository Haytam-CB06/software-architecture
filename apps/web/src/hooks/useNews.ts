import { useMemo, useSyncExternalStore } from 'react'
import { orderNews } from '../lib/orderStatus'
import { useAuth } from './useAuth'
import { useMyOrders } from './useOrders'

const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** News about the customer's orders, and how much of it is new on this device. */
export function useNews() {
  const { user } = useAuth()
  const { data: orders, error } = useMyOrders()
  const key = `news-seen-${user?.id}`
  const seen = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? '')
  const news = useMemo(() => orderNews(orders ?? []), [orders])

  return {
    news,
    loading: !orders && !error,
    unread: news.filter((item) => item.at > seen).length,
    markSeen: () => {
      if (!news[0] || news[0].at <= seen) return
      localStorage.setItem(key, news[0].at)
      listeners.forEach((listener) => listener())
    },
  }
}
