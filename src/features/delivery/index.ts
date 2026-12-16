import type { DeliveryEstimate, DeliveryOrder, DeliverySettings, Order, Product } from '@/models'
import { PickupError } from '@/features/pickup'
import { isValidOrder } from '@/features/orders/orderValidation'

export function isDeliverySettings(value: unknown): value is DeliverySettings {
  if (typeof value !== 'object' || value === null) return false
  const settings = value as Record<string, unknown>
  return settings.id === 'default' && ((settings.minMinutes === null && settings.maxMinutes === null) ||
    (typeof settings.minMinutes === 'number' && Number.isSafeInteger(settings.minMinutes) && settings.minMinutes > 0 &&
      typeof settings.maxMinutes === 'number' && Number.isSafeInteger(settings.maxMinutes) && settings.maxMinutes >= settings.minMinutes))
}

export function calculateDeliveryEstimate(createdAt: string, settings: DeliverySettings): DeliveryEstimate | null {
  if (!isDeliverySettings(settings)) throw new PickupError('INVALID_RULES', 'Cấu hình ETA Delivery không hợp lệ.')
  const start = Date.parse(createdAt)
  if (!Number.isFinite(start)) throw new PickupError('INVALID_DATE', 'Thời điểm tạo đơn không hợp lệ để tính ETA.')
  if (settings.minMinutes === null || settings.maxMinutes === null) return null
  const earliest = new Date(start + settings.minMinutes * 60_000)
  const latest = new Date(start + settings.maxMinutes * 60_000)
  if (!Number.isFinite(earliest.getTime()) || !Number.isFinite(latest.getTime())) throw new PickupError('INVALID_RULES', 'ETA Delivery vượt giới hạn ngày hợp lệ.')
  return { earliestAt: earliest.toISOString(), latestAt: latest.toISOString() }
}

export function validateDeliveryOrder(order: Order, products: readonly Product[]): asserts order is DeliveryOrder {
  if (!isValidOrder(order) || order.fulfillmentType !== 'delivery' || order.demoSeed ||
      order.status !== 'placed' || (order.paymentMethod === 'online' ? order.paymentStatus !== 'paid' : order.paymentStatus !== 'unpaid')) throw new PickupError('INVALID_ORDER', 'Đơn giao tận nơi mới phải có thông tin giao hàng, ETA và ở trạng thái đã đặt, đúng trạng thái thanh toán.')
  const byId = new Map(products.map((product) => [product.id, product]))
  for (const item of order.items) {
    if (!byId.get(item.productId)?.isAvailable) throw new PickupError('INVALID_ORDER', `Sản phẩm ${item.productId} hiện không khả dụng.`)
  }
}

export type { DeliveryOrder, DeliveryOrderInput, DeliverySettings, DeliveryEstimate } from '@/models'
