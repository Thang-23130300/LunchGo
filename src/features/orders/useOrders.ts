import { useMemo, useSyncExternalStore } from 'react'
import type { Order } from '@/models'
import { getOrdersByUserId, subscribeOrders } from './orderStorage'

export function useOrders(userId: number | null) {
  const snapshot = useSyncExternalStore(subscribeOrders,
    () => JSON.stringify(userId === null ? [] : getOrdersByUserId(userId)), () => '[]')
  return useMemo<Order[]>(() => JSON.parse(snapshot), [snapshot])
}
