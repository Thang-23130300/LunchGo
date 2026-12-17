/**
 * orderSync.ts – Gộp đơn từ API (JSON Server) và LocalStorage.
 *
 * Nguyên tắc:
 *   - Đơn demo (demoSeed) chỉ tồn tại ở LocalStorage → giữ nguyên bản local.
 *   - Đơn có mặt trên API → bản API là nguồn chân lý cho trạng thái
 *     (nhân viên quầy / dữ liệu kiểm thử cập nhật qua API).
 *   - Đơn chỉ có local (đơn cũ, đơn bị chặn ghi API) → dùng bản local.
 *   - Gộp theo orderId, mỗi đơn chỉ xuất hiện một lần.
 */

import type { Order } from '@/models'
import { isValidOrder } from './orderValidation'
import { getOrderByOrderId, updateOrderStatus as updateApiOrderStatus, updateOrderPaymentStatus as updateApiPaymentStatus } from '@/api/orders'
import { cacheApiOrder, getOrderById, updateOrderStatus } from './orderStorage'
import { applyReputationEvent } from '@/features/reputation/reputationStorage'
import { getBrowserStorage, type KeyValueStorage } from '@/utils/safeStorage'

/**
 * Gộp danh sách đơn local và API.
 * Hàm thuần (pure) để dễ kiểm thử.
 */
export function mergeLocalAndApiOrders(localOrders: Order[], apiOrders: unknown[]): Order[] {
  const merged = new Map<string, Order>()

  for (const order of localOrders) {
    if (isValidOrder(order)) merged.set(order.orderId, order)
  }

  for (const raw of apiOrders) {
    // Bỏ qua record json-server lỗi cấu trúc.
    if (!isValidOrder(raw)) continue
    const order = raw as Order
    // Đơn demo không bao giờ nằm trên API; nếu trùng id thì giữ bản local.
    const local = merged.get(order.orderId)
    if (local?.demoSeed) continue
    // Ưu tiên bản API cho đơn thật (nguồn chân lý trạng thái).
    merged.set(order.orderId, order)
  }

  return [...merged.values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

/** Lọc các đơn hợp lệ từ phản hồi API (phòng trường hợp cấu trúc lạ). */
export function filterValidApiOrders(apiOrders: unknown[]): Order[] {
  return apiOrders.filter(isValidOrder) as Order[]
}

/** Hủy trên nguồn có thẩm quyền trước, chỉ cập nhật cache/điểm khi đã xác nhận. */
export async function cancelOrderForUser(
  order: Order,
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): Promise<{ order: Order; cacheSaved: boolean; reputationSaved: boolean }> {
  if (!Number.isSafeInteger(userId) || userId <= 0 || order.userId !== userId) throw new Error('Bạn không có quyền hủy đơn này.')
  let cancelled: Order
  let cacheSaved = true
  if (order.demoSeed) {
    const saved = getOrderById(order.orderId, userId, storage)
    if (!saved?.demoSeed || (saved.status !== 'placed' && saved.status !== 'cancelled')) throw new Error('Đơn demo không còn ở trạng thái có thể hủy.')
    const updated = saved.status === 'cancelled' ? saved : updateOrderStatus(order.orderId, userId, 'cancelled', storage)
    if (!updated) throw new Error('Không thể lưu thao tác hủy đơn demo. Đơn chưa được hủy.')
    cancelled = updated
  } else {
    const remote = await getOrderByOrderId(order.orderId)
    if (remote && remote.userId !== userId) throw new Error('Bạn không có quyền hủy đơn này.')
    if (!remote) {
      // Chỉ đơn COD cũ không có lịch nhận mới có thể là đơn local-only.
      if (order.fulfillmentType !== undefined || order.paymentMethod !== 'cod') throw new Error('Không tìm thấy đơn trên máy chủ. Chưa xác nhận hủy đơn.')
      const saved = getOrderById(order.orderId, userId, storage)
      const updated = saved?.status === 'cancelled' ? saved : updateOrderStatus(order.orderId, userId, 'cancelled', storage)
      if (!updated) throw new Error('Không thể hủy đơn cũ trong trình duyệt.')
      cancelled = updated
    } else {
      cancelled = await updateApiOrderStatus(order.orderId, 'cancelled')
      if (!isValidOrder(cancelled) || cancelled.userId !== userId || cancelled.status !== 'cancelled') throw new Error('Máy chủ chưa xác nhận hủy đơn.')
      cacheSaved = cacheApiOrder(cancelled, storage)
    }
  }
  const reputation = applyReputationEvent(userId, {
    type: 'order_cancelled', orderId: cancelled.orderId, orderTotal: cancelled.total, appliedAt: cancelled.cancelledAt,
  }, storage)
  return { order: cancelled, cacheSaved, reputationSaved: reputation !== null }
}

/**
 * Xác nhận đã nhận món / nhận hàng: chuyển đơn sang trạng thái 'completed'.
 * Chỉ áp dụng cho đơn thật (không phải demo) đang ở trạng thái 'placed'.
 * Nếu đơn Pickup chưa thanh toán, đồng thời xác nhận đã thanh toán tại quầy.
 */
export async function confirmOrderForUser(
  order: Order,
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): Promise<{ order: Order; cacheSaved: boolean; reputationSaved: boolean }> {
  if (!Number.isSafeInteger(userId) || userId <= 0 || order.userId !== userId) throw new Error('Bạn không có quyền xác nhận đơn này.')
  if (order.status !== 'placed') throw new Error('Chỉ đơn đang chờ xử lý mới có thể xác nhận.')
  if (order.demoSeed) throw new Error('Đơn demo không thể xác nhận theo cách này.')

  const remote = await getOrderByOrderId(order.orderId)
  if (!remote) throw new Error('Không tìm thấy đơn trên máy chủ.')
  if (remote.userId !== userId) throw new Error('Bạn không có quyền xác nhận đơn này.')

  // Nếu Pickup chưa thanh toán, cập nhật thanh toán trước.
  if (order.fulfillmentType === 'pickup' && remote.paymentStatus === 'unpaid') {
    await updateApiPaymentStatus(order.orderId, 'paid')
  }

  const completed = await updateApiOrderStatus(order.orderId, 'completed')
  if (!isValidOrder(completed) || completed.userId !== userId || completed.status !== 'completed') {
    throw new Error('Máy chủ chưa xác nhận hoàn tất đơn.')
  }
  const cacheSaved = cacheApiOrder(completed, storage)
  const reputation = applyReputationEvent(userId, {
    type: 'order_completed', orderId: completed.orderId, orderTotal: completed.total, appliedAt: completed.completedAt,
  }, storage)
  return { order: completed, cacheSaved, reputationSaved: reputation !== null }
}
