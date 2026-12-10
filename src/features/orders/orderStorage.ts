import type { DemoSeedMetadata, DemoOrderStateHistory, Order, OrderItem, OrderStatus, SelectedOption } from '@/models'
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

function isDemoSeed(value: unknown): value is DemoSeedMetadata {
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

function isValidOrder(value: unknown): value is Order {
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
  const unique = [...new Map(orders.map((order) => [JSON.stringify([order.userId, order.orderId]), order])).values()]
  const versions = new Map<string, number>()
  for (const order of unique) {
    if (!order.demoSeed) continue
    const key = JSON.stringify([order.userId, order.demoSeed.owner])
    versions.set(key, Math.max(versions.get(key) ?? 0, order.demoSeed.version))
  }
  return unique.filter((order) => !order.demoSeed || order.demoSeed.userModified ||
    order.demoSeed.version === versions.get(JSON.stringify([order.userId, order.demoSeed.owner])))
}

function loadStoredUserOrders(userId: number | null, storage: KeyValueStorage | undefined): Order[] {
  const orders = [
    ...readOrders(ORDERS_STORAGE_KEY, storage).filter((order) => order.userId === userId),
    ...readOrders(getOrdersKey(userId), storage).filter((order) => order.userId === userId),
  ]
  return [...new Map(orders.map((order) => [order.orderId, order])).values()]
}

function loadUserOrders(userId: number | null, storage: KeyValueStorage | undefined): Order[] {
  return mergeOrders(loadStoredUserOrders(userId, storage))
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

/** Thay phiên bản seed của đúng người phụ trách, giữ đơn tự đặt và trạng thái đã sửa. */
export function installDemoOrders(
  userId: number,
  seed: DemoSeedMetadata,
  orders: Order[],
  storage: KeyValueStorage | undefined = getBrowserStorage(),
  history: DemoOrderStateHistory = {},
): boolean {
  if (!isUserId(userId) || !isDemoSeed(seed) || !orders.length ||
      !orders.every((order) => isValidOrder(order) && order.userId === userId &&
        order.demoSeed?.owner === seed.owner && order.demoSeed.version === seed.version) ||
      new Set(orders.map((order) => order.orderId)).size !== orders.length) return false
  const current = loadStoredUserOrders(userId, storage)
  if (current.some((order) => order.demoSeed?.owner === seed.owner && order.demoSeed.version > seed.version)) return false
  const savedReviews = readJson('lunchgo:v1:reviews', storage)
  const reviewedOrders = new Set<string>()
  if (typeof savedReviews === 'object' && savedReviews !== null && 'version' in savedReviews &&
      savedReviews.version === 1 && 'reviews' in savedReviews && Array.isArray(savedReviews.reviews)) {
    for (const review of savedReviews.reviews) {
      if (typeof review === 'object' && review !== null && 'userId' in review && review.userId === userId &&
          'orderId' in review && typeof review.orderId === 'string') reviewedOrders.add(review.orderId)
    }
  }
  const retained: Order[] = []
  for (const order of current) {
    if (order.demoSeed?.owner !== seed.owner || order.demoSeed.version === seed.version) {
      retained.push(order)
      continue
    }
    const prefix = `DEMO-${seed.owner.toUpperCase()}-V${order.demoSeed.version}-U${userId}-`
    const templateId = order.orderId.startsWith(prefix) ? order.orderId.slice(prefix.length) : ''
    const originalStatus = history[String(order.demoSeed.version)]?.[templateId]
    if (order.demoSeed.userModified || reviewedOrders.has(order.orderId) || (originalStatus && order.status !== originalStatus)) {
      retained.push({ ...order, demoSeed: { ...order.demoSeed, userModified: true } })
    }
  }
  const next = new Map(retained.map((order) => [order.orderId, order]))
  for (const order of orders) {
    const existing = next.get(order.orderId)
    if (existing && (existing.demoSeed?.owner !== seed.owner || existing.demoSeed.version !== seed.version)) return false
    if (!existing) next.set(order.orderId, order)
  }
  const merged = [...next.values()]
  return JSON.stringify(merged) === JSON.stringify(current) || persistOrders(getOrdersKey(userId), merged, storage)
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
    ...(order.demoSeed ? { demoSeed: { ...order.demoSeed, userModified: true } } : {}),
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
