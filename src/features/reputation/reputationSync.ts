/**
 * reputationSync.ts – Đối soát điểm uy tín theo trạng thái đơn hàng.
 *
 * Mục đích: đảm bảo mỗi đơn HOÀN TẤT / ĐÃ HỦY đều được cộng/trừ điểm
 * đúng một lần, kể khi trạng thái đến từ dữ liệu kiểm thử có kiểm soát
 * (seed demo, bản ghi API do bên kiểm thử cập nhật) thay vì thao tác UI.
 *
 * Guard trùng lặp nằm trong applyReputationEvent (theo orderId), nên hàm
 * này có thể gọi lại nhiều lần (mount, focus, refetch) an toàn.
 *
 * Lưu ý nghiệp vụ:
 *   - Người mua KHÔNG tự xác nhận đã nhận món. Trạng thái 'completed'
 *     chỉ đến từ quầy / dữ liệu kiểm thử có kiểm soát.
 *   - Sự kiện no_pickup KHÔNG suy ra từ trạng thái đơn; nó được ghi
 *     bằng dữ liệu kiểm thử riêng (xem sampleReputation.ts).
 */

import type { Order } from '@/models'
import { getBrowserStorage, type KeyValueStorage } from '@/utils/safeStorage'
import { applyReputationEvent, getReputation } from './reputationStorage'

/**
 * Với mỗi đơn completed/cancelled chưa có event điểm, áp dụng event tương ứng.
 * Trả về số event mới được áp dụng (0 nếu không có gì thay đổi).
 */
export function syncReputationWithOrders(
  userId: number | null,
  orders: Order[],
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): number {
  if (typeof userId !== 'number' || !Number.isSafeInteger(userId) || userId <= 0) return 0

  const record = getReputation(userId, storage)
  const seenOrderIds = new Set(record.events.map((event) => event.orderId))

  let applied = 0
  for (const order of orders) {
    if (order.userId !== userId || seenOrderIds.has(order.orderId)) continue

    if (order.status === 'completed') {
      applyReputationEvent(userId, {
        type: 'order_completed',
        orderId: order.orderId,
        orderTotal: order.total,
        appliedAt: order.completedAt,
        note: order.demoSeed ? 'Đơn demo hoàn tất' : undefined,
      }, storage)
      applied++
    } else if (order.status === 'cancelled') {
      applyReputationEvent(userId, {
        type: 'order_cancelled',
        orderId: order.orderId,
        orderTotal: order.total,
        appliedAt: order.cancelledAt,
        note: order.demoSeed ? 'Đơn demo bị hủy' : undefined,
      }, storage)
      applied++
    }
  }
  return applied
}
