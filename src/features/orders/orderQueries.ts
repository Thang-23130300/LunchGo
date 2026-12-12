
/**
 * Utility dùng chung cho review và sold count.
 */

import { getOrdersByUserId, loadOrders } from './orderStorage'
import { mergeLocalAndApiOrders } from './orderSync'
import type { Order } from '@/models'

/**
 * Gộp đơn local và API, ưu tiên API,
 * giữ đơn demo và loại bỏ đơn trùng.
 */
export function getMergedOrders(
  apiOrders: readonly Order[] = [],
  localOrders: readonly Order[] = loadOrders(),
): Order[] {
  return mergeLocalAndApiOrders(
    [...localOrders],
    [...apiOrders],
  )
}

/**
 * Chỉ lấy đơn hàng đã hoàn thành.
 */
export function getCompletedOrders(
  orders: readonly Order[] = loadOrders(),
): Order[] {
  return orders.filter(
    (order) => order.status === 'completed',
  )
}

/**
 * Kiểm tra quyền đánh giá sản phẩm.
 */
export function hasCompletedOrderWithProduct(
  userId: number,
  productId: string,
  orders: readonly Order[] = loadOrders(),
): boolean {
  return getCompletedOrders(orders).some(
    (order) =>
      order.userId === userId &&
      order.items.some(
        (item) => item.productId === productId,
      ),
  )
}

/**
 * Tính tổng số lượng sản phẩm đã bán.
 * Chỉ tính đơn completed.
 */
export function getSoldCountByProduct(
  productId: string,
  orders: readonly Order[] = loadOrders(),
): number {
  return getCompletedOrders(orders).reduce(
    (total, order) => {
      const matched = order.items
        .filter(
          (item) => item.productId === productId,
        )
        .reduce(
          (sum, item) => sum + item.quantity,
          0,
        )

      return total + matched
    },
    0,
  )
}

/**
 * Lấy đơn hoàn thành của một tài khoản.
 */
export function getCompletedOrdersByUser(
  userId: number,
  orders: readonly Order[] = getOrdersByUserId(userId),
): Order[] {
  return getCompletedOrders(orders)
    .filter((order) => order.userId === userId)
    .sort(
      (a, b) =>
        new Date(
          b.completedAt ?? b.createdAt,
        ).getTime() -
        new Date(
          a.completedAt ?? a.createdAt,
        ).getTime(),
    )
}
