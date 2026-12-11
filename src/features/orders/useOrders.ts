import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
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
  const [apiOrders, setApiOrders] = useState<Order[]>([])
  const [apiError, setApiError] = useState<string | null>(null)
  const userIdRef = useRef(userId)
  userIdRef.current = userId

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
    if (userId === null) {
      setApiOrders([])
      setApiError(null)
      return
    }

    const load = (signal?: AbortSignal) => {
      const filters: OrderFilters = { userId }
      getOrders(filters, signal)
        .then((orders) => {
          if (cancelled) return
          const valid = filterValidApiOrders(orders)
          // Chỉ giữ đơn thuộc đúng tài khoản (phòng API trả rộng).
          setApiOrders(valid.filter((order) => order.userId === userId))
          setApiError(null)
        })
        .catch(() => {
          if (cancelled) return
          // API offline → vẫn hiển thị đơn local, không chặn giao diện.
          setApiError('Không tải được đơn từ máy chủ; hiển thị dữ liệu đã lưu.')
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
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('lunchgo:orders-changed', onOrdersChanged)
    }
  }, [userId])

  const orders = useMemo(
    () => mergeLocalAndApiOrders(localOrders, apiOrders),
    [localOrders, apiOrders],
  )

  // Đối soát điểm uy tín: đơn completed/cancelled chưa có event sẽ được
  // cộng/trừ đúng một lần (guard theo orderId). Người mua không thể tự
  // xác nhận nhận món; trạng thái chỉ đến từ quầy hoặc dữ liệu kiểm thử.
  useEffect(() => {
    if (userId === null || orders.length === 0) return
    syncReputationWithOrders(userId, orders)
  }, [userId, orders])

  return { orders, apiError }
}
