import type { Order, OrderItem, PickupCapacity, PickupOrder, PickupRules, PickupSlot, Product } from '@/models'

import { isValidOrder, getOrderFulfillmentType, isPickupDate, isPickupSlot } from '@/features/orders/orderValidation'
export { isPickupDate, isPickupSlot } from '@/features/orders/orderValidation'

export const MAX_MEALS_PER_SLOT = 20

/** Booking closes at the start of the slot, using Vietnam time. */
export function assertPickupTimeAvailable(pickupDate: string, slot: PickupSlot, now = new Date()): void {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  const time = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now)
  if (!isPickupDate(pickupDate) || pickupDate < today) throw new PickupError('INVALID_DATE', 'Ngày nhận món phải từ hôm nay trở đi.')
  if (!isPickupSlot(slot) || !slot.isActive || (pickupDate === today && slot.startTime <= time)) {
    throw new PickupError('INVALID_SLOT', 'Khung giờ nhận món đã bắt đầu hoặc ngừng nhận đơn. Vui lòng chọn khung khác.')
  }
}

export class PickupError extends Error {
  readonly code: 'INVALID_ORDER' | 'INVALID_DATE' | 'INVALID_SLOT' | 'INVALID_RULES' | 'UNKNOWN_PRODUCT' | 'SLOT_FULL' | 'ORDER_EXISTS' | 'ORDER_NOT_FOUND' | 'INVALID_TRANSITION'

  constructor(code: PickupError['code'], message: string) {
    super(message)
    this.name = 'PickupError'
    this.code = code
  }
}

export function isPickupRules(value: unknown): value is PickupRules {
  if (typeof value !== 'object' || value === null) return false
  const rules = value as Record<string, unknown>
  return rules.id === 'default' && rules.maxMealsPerSlot === MAX_MEALS_PER_SLOT && rules.mealProductType === 'FOOD'
}

/** Dùng loại sản phẩm từ catalog, không đoán theo tiền tố ID hay tên món. */
export function calculateMealCount(items: readonly Pick<OrderItem, 'productId' | 'quantity'>[], products: readonly Product[]): number {
  const byId = new Map(products.map((product) => [product.id, product]))
  let count = 0
  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) throw new PickupError('INVALID_ORDER', 'Số lượng món phải là số nguyên dương.')
    const product = byId.get(item.productId)
    if (!product || (product.type !== 'FOOD' && product.type !== 'DRINK')) throw new PickupError('UNKNOWN_PRODUCT', `Không xác định được loại sản phẩm ${item.productId}.`)
    if (product.type === 'FOOD') count += item.quantity
    if (!Number.isSafeInteger(count)) throw new PickupError('INVALID_ORDER', 'Số phần ăn vượt giới hạn số nguyên an toàn.')
  }
  return count
}

export function checkPickupCapacity(
  pickupDate: string,
  slot: PickupSlot,
  requestedMeals: number,
  orders: readonly Order[],
  products: readonly Product[],
): PickupCapacity {
  if (!isPickupDate(pickupDate)) throw new PickupError('INVALID_DATE', 'Ngày nhận món phải là ngày hợp lệ theo định dạng YYYY-MM-DD.')
  if (!isPickupSlot(slot) || !slot.isActive) throw new PickupError('INVALID_SLOT', 'Khung giờ nhận món không tồn tại hoặc đã ngừng nhận đơn.')
  if (!Number.isSafeInteger(requestedMeals) || requestedMeals < 0) throw new PickupError('INVALID_ORDER', 'Số phần cần kiểm tra phải là số nguyên không âm.')
  let reservedMeals = 0
  const seen = new Set<string>()
  for (const order of orders) {
    if (!isValidOrder(order) || order.demoSeed || getOrderFulfillmentType(order) !== 'pickup' || order.pickupDate !== pickupDate || order.pickupSlotId !== slot.id ||
        (order.status !== 'placed' && order.status !== 'completed')) continue
    if (!order.orderId || seen.has(order.orderId)) throw new PickupError('INVALID_ORDER', 'Danh sách đơn nhận món có mã đơn trùng hoặc rỗng.')
    seen.add(order.orderId)
    // Tính lại từ món ăn thay vì tin mealCount có thể bị ghi thấp hơn thực tế.
    const count = calculateMealCount(order.items, products)
    if (count <= 0) continue
    reservedMeals += count
    if (!Number.isSafeInteger(reservedMeals)) throw new PickupError('INVALID_ORDER', 'Tổng số phần đã đặt không hợp lệ.')
  }
  const remainingMeals = Math.max(0, MAX_MEALS_PER_SLOT - reservedMeals)
  return { pickupDate, pickupSlotId: slot.id, capacity: MAX_MEALS_PER_SLOT, reservedMeals, remainingMeals, requestedMeals,
    isAvailable: reservedMeals <= MAX_MEALS_PER_SLOT && requestedMeals <= remainingMeals }
}

export function validatePickupOrder(order: Order, products: readonly Product[]): asserts order is PickupOrder {
  if (!isValidOrder(order) || getOrderFulfillmentType(order) !== 'pickup' || order.demoSeed ||
      order.status !== 'placed' || (order.paymentMethod === 'online' ? order.paymentStatus !== 'paid' : order.paymentStatus !== 'unpaid')) throw new PickupError('INVALID_ORDER', 'Đơn nhận tại quầy mới phải ở trạng thái đã đặt, đúng trạng thái thanh toán và có đủ lịch nhận.')
  const count = calculateMealCount(order.items, products)
  if (count > MAX_MEALS_PER_SLOT || order.mealCount !== count) throw new PickupError('INVALID_ORDER', 'Số phần ăn phải khớp món FOOD và không vượt quá 20.')
  const byId = new Map(products.map((product) => [product.id, product]))
  for (const item of order.items) {
    if (!byId.get(item.productId)?.isAvailable) throw new PickupError('INVALID_ORDER', `Sản phẩm ${item.productId} hiện không khả dụng.`)
    if (item.lineTotal !== item.unitPrice * item.quantity) throw new PickupError('INVALID_ORDER', 'Thành tiền của món không khớp số lượng và đơn giá.')
  }
  if (order.subtotal !== order.items.reduce((sum, item) => sum + item.lineTotal, 0) ||
      order.discount < 0 || order.discount > order.subtotal || order.total !== order.subtotal - order.discount) throw new PickupError('INVALID_ORDER', 'Tổng tiền đơn hàng không hợp lệ.')
}

export type { PickupSlot, PickupRules, PickupCapacity, PickupOrder } from '@/models'
