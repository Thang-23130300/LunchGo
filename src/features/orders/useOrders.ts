import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { Order } from '@/models'
import { getOrders, type OrderFilters } from '@/api'
import { getOrdersByUserId, subscribeOrders } from './orderStorage'
import { filterValidApiOrders, mergeLocalAndApiOrders } from './orderSync'
import { syncReputationWithOrders } from '@/features/reputation/reputationSync'

/**
 * useOrders – Đọc đơn của một tài khoản, gộp hai nguồn:
 *   1. LocalStorage (đơn demo + bản cache của đơn mới).
 *   2. API JSON Server (nguồn chân lý cho trạng thái đơn thật).
 *
 * Đồng bộ: refetch API khi có thay đổi cục bộ (orders-changed), khi tab
 * nhận lại focus, và khi đổi tài khoản. Đơn demo luôn giữ bản local.
 */
export function useOrders(userId: number | null) {
  const [apiSnapshot, setApiSnapshot] = useState<{ userId: number; orders: Order[]; error: string | null } | null>(null)
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((value) => value + 1), [])

  const snapshot = useSyncExternalStore(
    subscribeOrders,
    () => JSON.stringify(userId === null ? [] : getOrdersByUserId(userId)),
    () => '[]',
  )

  const localOrders = useMemo<Order[]>(() => {
    try { return JSON.parse(snapshot) } catch { return [] }
  }, [snapshot])

  // Fetch (và fetch lại) đơn từ API theo userId.
  useEffect(() => {
    let cancelled = false
    if (userId === null) return
    let controller: AbortController | undefined
    let requestId = 0

    const load = () => {
      controller?.abort()
      controller = new AbortController()
      const signal = controller.signal
      const currentRequest = ++requestId
      const filters: OrderFilters = { userId }
      getOrders(filters, signal)
        .then((orders) => {
          if (cancelled || signal.aborted || currentRequest !== requestId) return
          const valid = filterValidApiOrders(orders)
          // Chỉ giữ đơn thuộc đúng tài khoản (phòng API trả rộng).
          setApiSnapshot({ userId, orders: valid.filter((order) => order.userId === userId), error: null })
        })
        .catch(() => {
          if (cancelled || signal.aborted || currentRequest !== requestId) return
          // API offline → vẫn hiển thị đơn local, không chặn giao diện.
          setApiSnapshot((previous) => ({
            userId, orders: previous?.userId === userId ? previous.orders : [],
            error: 'Không tải được đơn từ máy chủ; hiển thị dữ liệu đã lưu.',
          }))
        })
    }

    load()
    // orders-changed / focus → tải lại để bắt cập nhật trạng thái từ quầy.
    const onFocus = () => load()
    const onOrdersChanged = () => load()
    window.addEventListener('focus', onFocus)
    window.addEventListener('lunchgo:orders-changed', onOrdersChanged)
    return () => {
      cancelled = true
      controller?.abort()
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('lunchgo:orders-changed', onOrdersChanged)
    }
  }, [userId, revision])

  const orders = useMemo(
    () => userId === null ? [] : mergeLocalAndApiOrders(
      localOrders.filter((order) => order.userId === userId),
      apiSnapshot?.userId === userId ? apiSnapshot.orders : [],
    ),
    [localOrders, apiSnapshot, userId],
  )

  // Đối soát điểm uy tín: đơn completed/cancelled chưa có event sẽ được
  // cộng/trừ đúng một lần (guard theo orderId). Người mua không thể tự
  // xác nhận nhận món; trạng thái chỉ đến từ quầy hoặc dữ liệu kiểm thử.
  useEffect(() => {
    if (userId === null || orders.length === 0) return
    syncReputationWithOrders(userId, orders)
  }, [userId, orders])

  return { orders, apiError: apiSnapshot?.userId === userId ? apiSnapshot.error : null,
    loading: userId !== null && apiSnapshot?.userId !== userId, refresh }
}
