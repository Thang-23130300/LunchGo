import type { DemoSeedMetadata, FulfillmentType, Order, OrderItem, PickupSlot, SelectedOption } from '@/models'

/** Nội dung nghiệp vụ của lần đặt; bỏ ID, thời gian và trạng thái do server cập nhật. */
export function getOrderRequestKey(order: Omit<Order, 'orderId' | 'createdAt'>): string {
  function stable(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(stable)
    if (typeof value !== 'object' || value === null) return value
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, stable(item)]))
  }
  return JSON.stringify(stable({
    userId: order.userId, customer: order.customer, items: order.items,
    subtotal: order.subtotal, discount: order.discount, voucherCode: order.voucherCode, total: order.total,
    fulfillmentType: getOrderFulfillmentType(order),
    paymentMethod: order.paymentMethod === 'counter' ? 'pay_at_counter' : order.paymentMethod,
    paymentReference: order.paymentReference,
    pickupDate: order.pickupDate, pickupSlotId: order.pickupSlotId, mealCount: order.mealCount,
  }))
}

export function isUserId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isMoney(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function isDemoSeed(value: unknown): value is DemoSeedMetadata {
  if (typeof value !== 'object' || value === null) return false
  const seed = value as Record<string, unknown>
  return seed.source === 'lunchgo-demo' && ['person1', 'person2', 'person3'].includes(seed.owner as string) &&
    typeof seed.version === 'number' && Number.isSafeInteger(seed.version) && seed.version >= 0 &&
    (seed.userModified === undefined || typeof seed.userModified === 'boolean')
}

function isOption(value: unknown): value is SelectedOption {
  if (typeof value !== 'object' || value === null) return false
  const option = value as Record<string, unknown>
  return typeof option.id === 'string' && typeof option.name === 'string' && isMoney(option.additionalPrice)
}

function isOrderItem(value: unknown): value is OrderItem {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return typeof item.itemId === 'string' && typeof item.productId === 'string' &&
    typeof item.productName === 'string' && typeof item.quantity === 'number' &&
    Number.isSafeInteger(item.quantity) && item.quantity > 0 && isMoney(item.unitPrice) &&
    isMoney(item.lineTotal) && Array.isArray(item.selectedOptions) && item.selectedOptions.every(isOption)
}

export function isValidOrder(value: unknown): value is Order {
  if (typeof value !== 'object' || value === null) return false
  const order = value as Record<string, unknown>
  if (typeof order.customer !== 'object' || order.customer === null) return false
  const customer = order.customer as Record<string, unknown>
  return typeof order.orderId === 'string' && order.orderId.length > 0 &&
    (order.demoSeed === undefined || isDemoSeed(order.demoSeed)) &&
    (isUserId(order.userId) || order.userId === null) &&
    typeof customer.customerName === 'string' && typeof customer.phone === 'string' &&
    typeof customer.address === 'string' && (customer.note === undefined || typeof customer.note === 'string') &&
    Array.isArray(order.items) && order.items.length > 0 && order.items.every(isOrderItem) &&
    isMoney(order.subtotal) && isMoney(order.discount) && isMoney(order.total) &&
    (order.voucherCode === null || typeof order.voucherCode === 'string') &&
    (order.paymentMethod === 'cod' || order.paymentMethod === 'counter' || order.paymentMethod === 'pay_at_counter' || order.paymentMethod === 'online') &&
    hasValidPaymentFields(order) && hasValidPickupFields(order) && hasValidDeliveryFields(order) &&
    ['placed', 'completed', 'cancelled'].includes(order.status as string) &&
    typeof order.createdAt === 'string' && Number.isFinite(Date.parse(order.createdAt)) &&
    (order.completedAt === undefined || (typeof order.completedAt === 'string' && Number.isFinite(Date.parse(order.completedAt)))) &&
    (order.cancelledAt === undefined || (typeof order.cancelledAt === 'string' && Number.isFinite(Date.parse(order.cancelledAt)))) &&
    ((order.fulfillmentType === undefined && order.paymentMethod === 'cod') || hasValidOrderTotals(order as unknown as Order))
}

/** Online chỉ xuất hiện trong Order chính thức sau xác nhận demo. */
function hasValidPaymentFields(order: Record<string, unknown>): boolean {
  if (order.paymentMethod !== 'online') return true
  return isUserId(order.userId) && (order.fulfillmentType === 'pickup' || order.fulfillmentType === 'delivery') &&
    order.paymentStatus === 'paid' && typeof order.paidAt === 'string' && Number.isFinite(Date.parse(order.paidAt)) &&
    typeof order.paymentReference === 'string' && order.paymentReference.trim().length > 0 &&
    Array.isArray(order.items) && order.items.every((item: unknown) => {
      if (!isOrderItem(item)) return false
      return isMoney(item.basePrice) && isMoney(item.newDiscountAmount) && item.newDiscountAmount <= item.basePrice &&
        item.unitPrice === item.basePrice - item.newDiscountAmount + item.selectedOptions.reduce((sum, option) => sum + option.additionalPrice, 0)
    })
}

function hasValidOrderTotals(order: Order): boolean {
  return new Set(order.items.map((item) => item.itemId)).size === order.items.length &&
    order.items.every((item) => item.lineTotal === item.unitPrice * item.quantity) &&
    order.subtotal === order.items.reduce((sum, item) => sum + item.lineTotal, 0) &&
    order.discount <= order.subtotal && order.total === order.subtotal - order.discount
}


/** Chỉ nhận diện fallback counter của Pickup cũ; không tự chuyển đơn COD/demo cũ thành đơn mới. */
export function getOrderFulfillmentType(order: Pick<Order, 'fulfillmentType' | 'paymentMethod'>): FulfillmentType | undefined {
  if (order.fulfillmentType !== undefined) return order.fulfillmentType
  return order.paymentMethod === 'counter' ? 'pickup' : undefined
}

export function isPickupDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function isPickupSlot(value: unknown): value is PickupSlot {
  if (typeof value !== 'object' || value === null) return false
  const slot = value as Record<string, unknown>
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/
  return typeof slot.id === 'string' && slot.id.trim().length > 0 &&
    typeof slot.startTime === 'string' && time.test(slot.startTime) &&
    typeof slot.endTime === 'string' && time.test(slot.endTime) && slot.startTime < slot.endTime &&
    typeof slot.isActive === 'boolean'
}

/** Đơn cũ thiếu toàn bộ thông tin pickup vẫn được đọc mà không tự đổi dữ liệu. */
export function hasValidPickupFields(order: Record<string, unknown>): boolean {
  if (order.paymentStatus !== undefined && order.paymentStatus !== 'unpaid' && order.paymentStatus !== 'paid') return false
  if (order.fulfillmentType !== undefined && order.fulfillmentType !== 'pickup' && order.fulfillmentType !== 'delivery') return false
  if (order.fulfillmentType === 'delivery') {
    return (order.paymentMethod === 'cod' || order.paymentMethod === 'online') && order.pickupDate === undefined && order.pickupSlotId === undefined &&
      (order.mealCount === undefined || (typeof order.mealCount === 'number' && Number.isSafeInteger(order.mealCount) && order.mealCount >= 0))
  }
  const hasPickup = order.fulfillmentType === 'pickup' || order.pickupDate !== undefined || order.pickupSlotId !== undefined || order.mealCount !== undefined || order.paymentMethod === 'counter' || order.paymentMethod === 'pay_at_counter'
  if (!hasPickup) return true
  return (order.paymentMethod === 'counter' || (order.fulfillmentType === 'pickup' && (order.paymentMethod === 'pay_at_counter' || order.paymentMethod === 'online'))) &&
    order.estimatedDelivery === undefined && isPickupDate(order.pickupDate) &&
    typeof order.pickupSlotId === 'string' && order.pickupSlotId.trim().length > 0 &&
    typeof order.mealCount === 'number' && Number.isSafeInteger(order.mealCount) && order.mealCount >= 0 &&
    (order.paymentStatus === 'unpaid' || order.paymentStatus === 'paid')
}

/** Các trường mới chỉ bắt buộc với đơn Delivery có fulfillmentType rõ ràng. */
export function hasValidDeliveryFields(order: Record<string, unknown>): boolean {
  if (order.fulfillmentType !== 'delivery') return order.estimatedDelivery === undefined
  if (typeof order.customer !== 'object' || order.customer === null) return false
  const customer = order.customer as Record<string, unknown>
  const eta = order.estimatedDelivery
  const estimate = typeof eta === 'object' && eta !== null ? eta as Record<string, unknown> : undefined
  return (order.paymentMethod === 'cod' || order.paymentMethod === 'online') && (order.paymentStatus === 'unpaid' || order.paymentStatus === 'paid') &&
    typeof customer.customerName === 'string' && customer.customerName.trim().length > 0 &&
    typeof customer.phone === 'string' && customer.phone.trim().length > 0 &&
    typeof customer.address === 'string' && customer.address.trim().length > 0 &&
    (eta === null || (estimate !== undefined && typeof estimate.earliestAt === 'string' && typeof estimate.latestAt === 'string' &&
      Number.isFinite(Date.parse(estimate.earliestAt)) && Number.isFinite(Date.parse(estimate.latestAt)) &&
      Date.parse(estimate.latestAt) >= Date.parse(estimate.earliestAt) &&
      typeof order.createdAt === 'string' && Date.parse(estimate.earliestAt) >= Date.parse(order.createdAt)))
}
