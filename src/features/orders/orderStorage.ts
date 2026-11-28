import type { Order, OrderItem, OrderStatus, SelectedOption } from '@/models'
import { getBrowserStorage, readJson, type KeyValueStorage } from '@/utils/safeStorage'

/** Khóa cũ chỉ dùng để đọc tương thích dữ liệu trước L07. */
export const ORDERS_STORAGE_KEY = 'lunchgo:v1:orders'
const ORDERS_PREFIX = `${ORDERS_STORAGE_KEY}:`
const ORDERS_CHANGED_EVENT = 'lunchgo:orders-changed'

export function getOrdersKey(userId: number | null): string {
  return `${ORDERS_PREFIX}${userId ?? 'guest'}`
}

function isUserId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isMoney(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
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

function isValidOrder(value: unknown): value is Order {
  if (typeof value !== 'object' || value === null) return false
  const order = value as Record<string, unknown>
  if (typeof order.customer !== 'object' || order.customer === null) return false
  const customer = order.customer as Record<string, unknown>
  return typeof order.orderId === 'string' && order.orderId.length > 0 &&
    (isUserId(order.userId) || order.userId === null) &&
    typeof customer.customerName === 'string' && typeof customer.phone === 'string' &&
    typeof customer.address === 'string' && (customer.note === undefined || typeof customer.note === 'string') &&
    Array.isArray(order.items) && order.items.length > 0 && order.items.every(isOrderItem) &&
    isMoney(order.subtotal) && isMoney(order.discount) && isMoney(order.total) &&
    (order.voucherCode === null || typeof order.voucherCode === 'string') && order.paymentMethod === 'cod' &&
    ['placed', 'completed', 'cancelled'].includes(order.status as string) &&
    typeof order.createdAt === 'string' && Number.isFinite(Date.parse(order.createdAt)) &&
    (order.completedAt === undefined || (typeof order.completedAt === 'string' && Number.isFinite(Date.parse(order.completedAt)))) &&
    (order.cancelledAt === undefined || (typeof order.cancelledAt === 'string' && Number.isFinite(Date.parse(order.cancelledAt))))
}

function readOrders(key: string, storage: KeyValueStorage | undefined): Order[] {
  const saved = readJson(key, storage)
  if (typeof saved !== 'object' || saved === null || !('version' in saved) || saved.version !== 1 ||
      !('orders' in saved) || !Array.isArray(saved.orders)) return []
  return saved.orders.filter(isValidOrder)
}

function scopedKeys(storage: KeyValueStorage | undefined): string[] {
  const keys: string[] = []
  try {
    for (let i = 0; i < (storage?.length ?? 0); i++) {
      const key = storage?.key?.(i)
      if (key?.startsWith(ORDERS_PREFIX) && /^(guest|[1-9]\d*)$/.test(key.slice(ORDERS_PREFIX.length))) keys.push(key)
    }
  } catch { /* Đọc khóa cũ vẫn hoạt động nếu trình duyệt chặn duyệt storage. */ }
  return keys
}

function mergeOrders(orders: Order[]): Order[] {
  return [...new Map(orders.map((order) => [JSON.stringify([order.userId, order.orderId]), order])).values()]
}

function loadUserOrders(userId: number | null, storage: KeyValueStorage | undefined): Order[] {
  return mergeOrders([
    ...readOrders(ORDERS_STORAGE_KEY, storage).filter((order) => order.userId === userId),
    ...readOrders(getOrdersKey(userId), storage).filter((order) => order.userId === userId),
  ])
}

/** Chỉ dùng tổng hợp lượt bán; giao diện tài khoản dùng getOrdersByUserId. */
export function loadOrders(storage: KeyValueStorage | undefined = getBrowserStorage()): Order[] {
  return mergeOrders([
    ...readOrders(ORDERS_STORAGE_KEY, storage),
    ...scopedKeys(storage).flatMap((key) => readOrders(key, storage).filter((order) => getOrdersKey(order.userId) === key)),
  ])
}

function notifyOrders() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(ORDERS_CHANGED_EVENT))
}

function persistOrders(key: string, orders: Order[], storage: KeyValueStorage | undefined): boolean {
  if (!storage) return false
  try {
    const value = JSON.stringify({ version: 1, orders })
    storage.setItem(key, value)
    if (storage.getItem(key) !== value) return false
    notifyOrders()
    return true
  } catch { return false }
}

/** Giữ helper nhập dữ liệu cũ; Checkout ghi theo tài khoản qua addOrder. */
export function saveOrders(orders: Order[], storage: KeyValueStorage | undefined = getBrowserStorage()): boolean {
  return orders.every(isValidOrder) && persistOrders(ORDERS_STORAGE_KEY, orders, storage)
}

export function addOrder(order: Order, storage: KeyValueStorage | undefined = getBrowserStorage()): boolean {
  if (!isValidOrder(order)) return false
  const orders = loadUserOrders(order.userId, storage)
  if (orders.some((saved) => saved.orderId === order.orderId)) return false
  return persistOrders(getOrdersKey(order.userId), [...orders, order], storage)
}

/** Không trả đơn khách hoặc đơn thuộc tài khoản khác. */
export function getOrderById(orderId: string, userId: number | null, storage: KeyValueStorage | undefined = getBrowserStorage()): Order | null {
  if (!isUserId(userId)) return null
  return loadUserOrders(userId, storage).find((order) => order.orderId === orderId) ?? null
}

export function getOrdersByUserId(userId: number, storage: KeyValueStorage | undefined = getBrowserStorage()): Order[] {
  if (!isUserId(userId)) return []
  return loadUserOrders(userId, storage).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export function updateOrderStatus(
  orderId: string,
  userId: number | null,
  newStatus: OrderStatus,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): Order | null {
  const order = getOrderById(orderId, userId, storage)
  if (!order || order.status !== 'placed' || (newStatus !== 'completed' && newStatus !== 'cancelled')) return null
  const updated: Order = {
    ...order, status: newStatus,
    ...(newStatus === 'completed' ? { completedAt: new Date().toISOString() } : { cancelledAt: new Date().toISOString() }),
  }
  const orders = loadUserOrders(userId, storage).map((saved) => saved.orderId === orderId ? updated : saved)
  return persistOrders(getOrdersKey(userId), orders, storage) ? updated : null
}

/** Dành cho thao tác xóa dữ liệu local khi phát triển. */
export function clearAllOrders(storage: KeyValueStorage | undefined = getBrowserStorage()): void {
  for (const key of [...scopedKeys(storage), ORDERS_STORAGE_KEY]) persistOrders(key, [], storage)
}

export function subscribeOrders(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === ORDERS_STORAGE_KEY || event.key.startsWith(ORDERS_PREFIX)) listener()
  }
  window.addEventListener(ORDERS_CHANGED_EVENT, listener)
  window.addEventListener('storage', handleStorage)
  window.addEventListener('focus', listener)
  return () => {
    window.removeEventListener(ORDERS_CHANGED_EVENT, listener)
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('focus', listener)
  }
}
