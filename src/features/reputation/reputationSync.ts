/**
 * reputationSync.ts – Đối soát điểm uy tín theo trạng thái đơn hàng.
 *
 * Mục đích: đảm bảo mỗi đơn HOÀN TẤT / ĐÃ HỦY đều được cộng/trừ điểm
 * đúng một lần, kể khi trạng thái đến từ dữ liệu kiểm thử có kiểm soát
 * (seed demo, bản ghi API do bên kiểm thử cập nhật) thay vì thao tác UI.
 *
 * Sự kiện được áp theo trình tự thời gian nghiệp vụ (cũ → mới), không phụ
 * thuộc thứ tự hiển thị của danh sách đơn (mới nhất trước), để cùng một
 * lịch sử đơn luôn cho cùng kết quả điểm dù thứ tự đầu vào khác nhau.
 *
 * Guard trùng lặp nằm trong applyReputationEvent (theo orderId), nên hàm
 * này có thể gọi lại nhiều lần (mount, focus, refetch) an toàn.
 *
 * Lưu ý nghiệp vụ:
 *   - Người mua KHÔNG tự xác nhận đã nhận món. Trạng thái 'completed'
 *     chỉ đến từ quầy / dữ liệu kiểm thử có kiểm soát.
 *   - Sự kiện no_pickup KHÔNG suy ra từ trạng thái đơn; nó được ghi
 *     bằng sự kiện riêng khi phát sinh nghiệp vụ này.
 */

import type { Order } from '@/models'
import { getBrowserStorage, type KeyValueStorage } from '@/utils/safeStorage'
import { getOrders } from '@/api/orders'
import { getOrdersByUserId } from '@/features/orders/orderStorage'
import { filterValidApiOrders, mergeLocalAndApiOrders } from '@/features/orders/orderSync'
import { applyReputationEvent, consumeVoucherGrant, getReputation, reconcileVoucherGrantHistory } from './reputationStorage'

/** Thời điểm nghiệp vụ dùng để đối soát điểm của một đơn. */
function eventAppliedAt(order: Order): string {
  if (order.status === 'completed') return order.completedAt ?? order.createdAt
  if (order.status === 'cancelled') return order.cancelledAt ?? order.createdAt
  return order.createdAt
}

/**
 * Với mỗi đơn completed/cancelled chưa có event, áp dụng event tương ứng
 * theo thứ tự thời gian tăng dần. Trả về số event mới được áp dụng
 * (0 nếu không có gì thay đổi).
 */
export function syncReputationWithOrders(
  userId: number | null,
  orders: Order[],
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): number {
  if (typeof userId !== 'number' || !Number.isSafeInteger(userId) || userId <= 0) return 0

  const record = getReputation(userId, storage)
  const seenOrderIds = new Set(record.events.map((event) => event.orderId))

  const pending = orders
    .filter((order) =>
      order.userId === userId &&
      (order.status === 'completed' || order.status === 'cancelled') &&
      !seenOrderIds.has(order.orderId),
    )
    .map((order) => ({ order, appliedAt: eventAppliedAt(order) }))
    .sort((a, b) => {
      const diff = Date.parse(a.appliedAt) - Date.parse(b.appliedAt)
      if (diff !== 0) return diff
      return a.order.orderId < b.order.orderId ? -1 : a.order.orderId > b.order.orderId ? 1 : 0
    })

  let applied = 0
  for (const { order } of pending) {
    if (order.status === 'completed') {
      const saved = applyReputationEvent(userId, {
        type: 'order_completed',
        orderId: order.orderId,
        orderTotal: order.total,
        appliedAt: order.completedAt,
        note: order.demoSeed ? 'Đơn demo hoàn tất' : undefined,
      }, storage)
      if (!saved) throw new Error('Không thể lưu điểm uy tín. Vui lòng kiểm tra quyền lưu trữ trình duyệt.')
      applied++
    } else {
      const saved = applyReputationEvent(userId, {
        type: 'order_cancelled',
        orderId: order.orderId,
        orderTotal: order.total,
        appliedAt: order.cancelledAt,
        note: order.demoSeed ? 'Đơn demo bị hủy' : undefined,
      }, storage)
      if (!saved) throw new Error('Không thể lưu điểm uy tín. Vui lòng kiểm tra quyền lưu trữ trình duyệt.')
      applied++
    }
  }
  // Keep the original entitlement dates when reconstructing imported history.
  getReputation(userId, storage)
  reconcileVoucherGrantHistory(userId, orders, storage)
  for (const order of [...orders].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))) {
    if (order.userId !== userId || order.status === 'cancelled' ||
        order.voucherCode !== 'LUCKY50' || order.discount <= 0) continue
    consumeVoucherGrant(userId, 'LUCKY50', storage, order.orderId, order.createdAt)
  }
  return applied
}

/** Always verify the account's history before a new order is submitted. */
export async function refreshReputationFromOrders(userId: number, storage: KeyValueStorage | undefined = getBrowserStorage()) {
  const orders = filterValidApiOrders(await getOrders({ userId })).filter((order) => order.userId === userId)
  syncReputationWithOrders(userId, mergeLocalAndApiOrders(getOrdersByUserId(userId, storage), orders), storage)
  return getReputation(userId, storage)
}
