
import { useSyncExternalStore } from 'react'
import { getOrders } from '@/api'
import type { Order } from '@/models'
import { getMergedOrders } from '@/features/orders/orderQueries'
import { subscribeOrders } from '@/features/orders/orderStorage'
import { filterValidApiOrders } from '@/features/orders/orderSync'
import { isLegacySampleOrder } from '@/models/demo'

// Dữ liệu dùng chung cho tất cả ProductCard và ProductPage.
let apiOrders: Order[] = []
let soldCounts = new Map<string, number>()

const listeners = new Set<() => void>()

let pendingRequest: Promise<void> | null = null
let refreshQueued = false
let unsubscribeOrders: (() => void) | null = null

function notify() {
  listeners.forEach((listener) => listener())
}

export function calculateSoldCounts(orders: readonly Order[]): Map<string, number> {
  const nextCounts = new Map<string, number>()
  const purchases = orders.filter((order) => !isLegacySampleOrder(order))
  for (const order of purchases) {
    if (order.status !== 'completed') continue

    for (const item of order.items) {
      const previous = nextCounts.get(item.productId) ?? 0

      nextCounts.set(
        item.productId,
        previous + item.quantity,
      )
    }
  }
  return nextCounts
}

function rebuildSoldCounts() {
  soldCounts = calculateSoldCounts(getMergedOrders(apiOrders))
  notify()
}

// Chỉ thực hiện một request tại một thời điểm.
function refreshApiOrders() {
  if (pendingRequest) {
    refreshQueued = true
    return pendingRequest
  }

  pendingRequest = getOrders()
    .then((orders) => {
      apiOrders = filterValidApiOrders(orders)
      rebuildSoldCounts()
    })
    .catch(() => {
      // API offline: giữ snapshot API gần nhất
      // và tiếp tục sử dụng dữ liệu local.
      rebuildSoldCounts()
    })
    .finally(() => {
      pendingRequest = null

      if (refreshQueued) {
        refreshQueued = false

        if (listeners.size > 0) {
          void refreshApiOrders()
        }
      }
    })

  return pendingRequest
}

function handleOrdersChanged() {
  rebuildSoldCounts()
  void refreshApiOrders()
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible') {
    handleOrdersChanged()
  }
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange)

  // Chỉ đăng ký listener và tải API một lần
  // khi component đầu tiên sử dụng hook.
  if (listeners.size === 1) {
    unsubscribeOrders = subscribeOrders(
      handleOrdersChanged,
    )

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange,
    )

    rebuildSoldCounts()
    void refreshApiOrders()
  }

  return () => {
    listeners.delete(onStoreChange)

    // Dọn listener khi không còn component sử dụng.
    if (listeners.size === 0) {
      unsubscribeOrders?.()
      unsubscribeOrders = null

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange,
      )
    }
  }
}

export function useSoldCount(
  productId: string,
  baseSoldCount = 0,
): number {
  return useSyncExternalStore(
    subscribe,
    () =>
      baseSoldCount +
      (soldCounts.get(productId) ?? 0),
    () => baseSoldCount,
  )
}
