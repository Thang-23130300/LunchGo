import type { ApiOrder, DeliveryOrderInput, DeliverySettings, FulfillmentType, Order, OrderStatus, PaymentStatus, PickupCapacity, PickupOrder, PickupRules, PickupSlot } from '@/models'
import { getJson, patchJson, postJson } from './client'
import { getProducts } from './products'
import { assertPickupTimeAvailable, calculateMealCount, checkPickupCapacity, isPickupDate, isPickupRules, isPickupSlot, PickupError, validatePickupOrder } from '@/features/pickup'
import { isValidOrder, getOrderFulfillmentType, getOrderRequestKey } from '@/features/orders/orderValidation'
import { calculateDeliveryEstimate, isDeliverySettings, validateDeliveryOrder } from '@/features/delivery'

export interface OrderFilters {
  userId?: number | null
  pickupDate?: string
  pickupSlotId?: string
  status?: OrderStatus
  fulfillmentType?: FulfillmentType
}

export function getOrders(filters: OrderFilters = {}, signal?: AbortSignal): Promise<ApiOrder[]> {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value !== undefined) query.set(key, String(value))
  return getJson<ApiOrder[]>(`orders${query.size ? `?${query}` : ''}`, signal)
}

export async function getOrderByOrderId(orderId: string, signal?: AbortSignal): Promise<ApiOrder | null> {
  if (!orderId.trim()) throw new TypeError('Mã đơn hàng không được để trống.')
  const orders = await getJson<ApiOrder[]>(`orders?${new URLSearchParams({ orderId })}`, signal)
  if (orders.length > 1) throw new PickupError('ORDER_EXISTS', 'Có nhiều bản ghi API cùng mã đơn hàng; cần xử lý dữ liệu trùng trước khi cập nhật.')
  return orders[0] ?? null
}

export async function getPickupSlots(signal?: AbortSignal): Promise<PickupSlot[]> {
  const slots = await getJson<PickupSlot[]>('pickupSlots', signal)
  if (!Array.isArray(slots) || !slots.every(isPickupSlot) || new Set(slots.map((slot) => slot.id)).size !== slots.length) throw new PickupError('INVALID_SLOT', 'Dữ liệu khung giờ nhận món không hợp lệ.')
  return slots
}

export async function getPickupRules(signal?: AbortSignal): Promise<PickupRules> {
  const rules = await getJson<PickupRules>('pickupRules/default', signal)
  if (!isPickupRules(rules)) throw new PickupError('INVALID_RULES', 'Quy tắc nhận món phải giới hạn 20 phần FOOD mỗi ngày và khung giờ.')
  return rules
}

export async function getPickupCapacity(pickupDate: string, pickupSlotId: string, requestedMeals = 0, signal?: AbortSignal): Promise<PickupCapacity> {
  if (!isPickupDate(pickupDate)) throw new PickupError('INVALID_DATE', 'Ngày nhận món không hợp lệ.')
  const [slots, , orders, products] = await Promise.all([
    getPickupSlots(signal), getPickupRules(signal), getOrders({ pickupDate, pickupSlotId }, signal), getProducts(signal),
  ])
  const slot = slots.find((candidate) => candidate.id === pickupSlotId)
  if (!slot) throw new PickupError('INVALID_SLOT', 'Không tìm thấy khung giờ nhận món.')
  return checkPickupCapacity(pickupDate, slot, requestedMeals, orders.filter(isValidOrder), products)
}

/**
 * Tải sức chứa cho TẤT CẢ slot active trong 1 ngày bằng ~4 API calls.
 * So với getPickupCapacity gọi N lần (34 calls cho 8 slots), hàm này:
 *   1. GET /pickupSlots          — 1 lần
 *   2. GET /pickupRules/default  — 1 lần
 *   3. GET /products             — 1 lần
 *   4. GET /orders?pickupDate=X  — 1 lần (lấy tất cả đơn của ngày, filter theo slot ở client)
 */
export async function getPickupCapacityBatch(
  pickupDate: string,
  requestedMeals = 0,
  signal?: AbortSignal,
): Promise<{ slots: PickupSlot[]; capacities: PickupCapacity[] }> {
  if (!isPickupDate(pickupDate)) throw new PickupError('INVALID_DATE', 'Ngày nhận món không hợp lệ.')
  const [slots, , allOrders, products] = await Promise.all([
    getPickupSlots(signal),
    getPickupRules(signal),
    getOrders({ pickupDate }, signal),
    getProducts(signal),
  ])
  const validOrders = allOrders.filter(isValidOrder)
  const activeSlots = slots.filter((s) => s.isActive)
  const capacities = activeSlots.map((slot) => {
    const slotOrders = validOrders.filter((o) => o.pickupSlotId === slot.id)
    return checkPickupCapacity(pickupDate, slot, requestedMeals, slotOrders, products)
  })
  return { slots: [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime)), capacities }
}

async function submitPickupOrder(order: PickupOrder, signal?: AbortSignal): Promise<ApiOrder> {
  if (!isValidOrder(order)) throw new PickupError('INVALID_ORDER', 'Cấu trúc đơn nhận tại quầy không hợp lệ.')
  const existing = await findMatchingOrder(order, signal)
  if (existing) return existing
  const products = await getProducts(signal)
  validatePickupOrder(order, products)
  const slots = await getPickupSlots(signal)
  const slot = slots.find((candidate) => candidate.id === order.pickupSlotId)
  if (!slot) throw new PickupError('INVALID_SLOT', 'Không tìm thấy khung giờ nhận món.')
  assertPickupTimeAvailable(order.pickupDate, slot)
  const capacity = await getPickupCapacity(order.pickupDate, order.pickupSlotId, calculateMealCount(order.items, products), signal)
  if (!capacity.isAvailable) throw new PickupError('SLOT_FULL', `Khung giờ này chỉ còn ${capacity.remainingMeals} phần ăn.`)
  assertPickupTimeAvailable(order.pickupDate, slot)
  return postWithRecovery(order, signal)
}

/** Cùng mã và cùng nội dung trả lại đơn đã lưu; cùng mã nhưng khác nội dung vẫn báo xung đột. */
async function findMatchingOrder(order: Order, signal?: AbortSignal): Promise<ApiOrder | null> {
  const existing = await getOrderByOrderId(order.orderId, signal)
  if (!existing) return null
  if (!isValidOrder(existing) || existing.demoSeed || getOrderRequestKey(existing) !== getOrderRequestKey(order) ||
      (order.paymentMethod === 'online' && existing.paidAt !== order.paidAt)) {
    throw new PickupError('ORDER_EXISTS', 'Mã đơn này đã được dùng cho nội dung khác. Vui lòng kiểm tra lịch sử đơn hàng.')
  }
  return existing
}

/** POST có thể đã thành công dù client mất phản hồi; thử đối soát trước khi yêu cầu người dùng gửi lại. */
async function postWithRecovery(order: Order, signal?: AbortSignal): Promise<ApiOrder> {
  try { return await postJson<ApiOrder>('orders', order, signal) }
  catch (error) {
    if (!signal?.aborted) {
      try {
        const existing = await findMatchingOrder(order, signal)
        if (existing) return existing
      } catch (recoveryError) {
        if (recoveryError instanceof PickupError && recoveryError.code === 'ORDER_EXISTS') throw recoveryError
      }
    }
    throw error
  }
}

let orderWriteQueue: Promise<void> = Promise.resolve()

/** Tuần tự hóa việc đặt trong cùng tab; JSON Server không có giao dịch giữ chỗ giữa nhiều máy/tab. */
export function createPickupOrder(order: PickupOrder, signal?: AbortSignal): Promise<ApiOrder> {
  const snapshot = structuredClone(order)
  // Đọc alias counter cũ, nhưng đơn mới ghi hình thức và phương thức chuẩn.
  if (snapshot.fulfillmentType === undefined) snapshot.fulfillmentType = 'pickup'
  if (snapshot.paymentMethod === 'counter') snapshot.paymentMethod = 'pay_at_counter'
  const write = orderWriteQueue.then(() => submitPickupOrder(snapshot, signal))
  orderWriteQueue = write.then(() => undefined, () => undefined)
  return write
}

export async function getDeliverySettings(signal?: AbortSignal): Promise<DeliverySettings> {
  const settings = await getJson<DeliverySettings>('deliverySettings/default', signal)
  if (!isDeliverySettings(settings)) throw new PickupError('INVALID_RULES', 'Cấu hình ETA Delivery không hợp lệ.')
  return settings
}

async function submitDeliveryOrder(order: DeliveryOrderInput, signal?: AbortSignal): Promise<ApiOrder> {
  const request = { ...order, estimatedDelivery: order.estimatedDelivery ?? null }
  if (!isValidOrder(request)) throw new PickupError('INVALID_ORDER', 'Cấu trúc đơn giao hàng không hợp lệ.')
  const existing = await findMatchingOrder(request, signal)
  if (existing) return existing
  const [products, settings] = await Promise.all([getProducts(signal), getDeliverySettings(signal)])
  const snapshot = { ...order, estimatedDelivery: calculateDeliveryEstimate(order.createdAt, settings) }
  validateDeliveryOrder(snapshot, products)
  return postWithRecovery(snapshot, signal)
}

/** Delivery không đọc khung giờ hoặc sức chứa Pickup; vẫn chặn gửi trùng mã trong cùng tab. */
export function createDeliveryOrder(order: DeliveryOrderInput, signal?: AbortSignal): Promise<ApiOrder> {
  const snapshot = structuredClone(order)
  const write = orderWriteQueue.then(() => submitDeliveryOrder(snapshot, signal))
  orderWriteQueue = write.then(() => undefined, () => undefined)
  return write
}

/** Hai hình thức cùng POST /orders. Payload COD cũ thiếu fulfillmentType vẫn được giữ nguyên. */
export function createOrder(order: Order, signal?: AbortSignal): Promise<ApiOrder> {
  if (order.fulfillmentType === 'delivery') return createDeliveryOrder(order as DeliveryOrderInput, signal)
  if (getOrderFulfillmentType(order) === 'pickup' || order.paymentMethod === 'pay_at_counter' || order.pickupDate !== undefined || order.pickupSlotId !== undefined || order.mealCount !== undefined) {
    return createPickupOrder(order as PickupOrder, signal)
  }
  if (order.fulfillmentType !== undefined || order.estimatedDelivery !== undefined || order.paymentMethod !== 'cod') {
    return Promise.reject(new PickupError('INVALID_ORDER', 'Hình thức nhận hàng hoặc phương thức thanh toán không hợp lệ.'))
  }
  return postJson<ApiOrder>('orders', order, signal)
}

async function requireOrder(orderId: string, signal?: AbortSignal): Promise<ApiOrder> {
  const order = await getOrderByOrderId(orderId, signal)
  if (!order) throw new PickupError('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng trên API.')
  if (!isValidOrder(order) || typeof order.id !== 'string' || !order.id) throw new PickupError('INVALID_ORDER', 'Đơn hàng không hợp lệ hoặc thiếu id bản ghi JSON Server.')
  return order
}

export async function updateOrderStatus(orderId: string, status: OrderStatus, signal?: AbortSignal): Promise<ApiOrder> {
  const order = await requireOrder(orderId, signal)
  if (order.status === status) return order
  if (order.status !== 'placed' || (status !== 'completed' && status !== 'cancelled')) throw new PickupError('INVALID_TRANSITION', 'Chỉ đơn đã đặt mới được chuyển sang hoàn tất hoặc hủy.')
  return patchJson<ApiOrder>(`orders/${encodeURIComponent(order.id)}`, {
    status,
    ...(status === 'completed' ? { completedAt: new Date().toISOString() } : { cancelledAt: new Date().toISOString() }),
  }, signal)
}

export async function updateOrderPaymentStatus(orderId: string, paymentStatus: PaymentStatus, signal?: AbortSignal): Promise<ApiOrder> {
  const order = await requireOrder(orderId, signal)
  if (paymentStatus !== 'unpaid' && paymentStatus !== 'paid') throw new PickupError('INVALID_ORDER', 'Trạng thái thanh toán không hợp lệ.')
  if (order.paymentStatus === paymentStatus) return order
  if (getOrderFulfillmentType(order) === undefined || order.status === 'cancelled' || order.paymentStatus === 'paid' || paymentStatus !== 'paid') throw new PickupError('INVALID_TRANSITION', 'Chỉ xác nhận đã thanh toán cho đơn Pickup/Delivery chưa thanh toán và chưa hủy.')
  return patchJson<ApiOrder>(`orders/${encodeURIComponent(order.id)}`, { paymentStatus }, signal)
}
