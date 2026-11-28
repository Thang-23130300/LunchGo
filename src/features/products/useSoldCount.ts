
import { useSyncExternalStore } from 'react'
import { getSoldCountByProduct } from '@/features/orders/orderQueries'
import { subscribeOrders } from '@/features/orders/orderStorage'

function subscribe(onStoreChange: () => void) {
  const unsubscribe = subscribeOrders(onStoreChange)

  document.addEventListener(
    'visibilitychange',
    onStoreChange
  )

  return () => {
    unsubscribe()

    document.removeEventListener(
      'visibilitychange',
      onStoreChange
    )
  }
}

export function useSoldCount(
  productId: string,
  baseSoldCount = 0
): number {
  return useSyncExternalStore(
    subscribe,
    () =>
      baseSoldCount +
      getSoldCountByProduct(productId),
    () => baseSoldCount
  )
}
