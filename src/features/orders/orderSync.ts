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
