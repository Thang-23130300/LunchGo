import type { Order, OrderDraft } from '@/models/order'
import { getOrderRequestKey } from '@/features/orders/orderValidation'
import { getBrowserStorage, readJson, type KeyValueStorage } from '@/utils/safeStorage'

export type CustomerInfo = Required<Omit<OrderDraft, 'paymentMethod'>>

export type { SelectedOption as OrderDraftOption } from '@/models/customization'
export type { OrderItem as OrderDraftItem, Order as ConfirmedOrder, OrderStatus } from '@/models/order'

export function generateOrderId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `ORD-${crypto.randomUUID()}`
  const ts = Date.now()
  const rand = Math.floor(Math.random() * 9000) + 1000
  return `ORD-${ts}-${rand}`
}

type CheckoutAttempt = { fingerprint: string; orderId: string; createdAt: string }
const attempts = new Map<string, CheckoutAttempt>()
const attemptKey = (userId: number | null) => `lunchgo:v1:checkout-attempt:${userId ?? 'guest'}`

/** Đọc lần gửi chưa xác nhận, không tạo mã mới trong lúc render. */
export function findCheckoutAttempt(
  order: Omit<Order, 'orderId' | 'createdAt'>,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): CheckoutAttempt | undefined {
  const key = attemptKey(order.userId)
  const fingerprint = getOrderRequestKey(order)
  return [readJson(key, storage), attempts.get(key)].find((value): value is CheckoutAttempt =>
    typeof value === 'object' && value !== null && 'fingerprint' in value && value.fingerprint === fingerprint &&
    'orderId' in value && typeof value.orderId === 'string' && value.orderId.startsWith('ORD-') &&
    'createdAt' in value && typeof value.createdAt === 'string' && Number.isFinite(Date.parse(value.createdAt)),
  )
}

/** Giữ mã đơn qua retry/F5; thay nội dung giỏ, liên hệ hoặc lịch nhận sẽ bắt đầu lần đặt mới. */
export function getCheckoutAttempt(
  order: Omit<Order, 'orderId' | 'createdAt'>,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): Pick<Order, 'orderId' | 'createdAt'> {
  const key = attemptKey(order.userId)
  const attempt = findCheckoutAttempt(order, storage) ?? { fingerprint: getOrderRequestKey(order), orderId: generateOrderId(), createdAt: new Date().toISOString() }
  attempts.set(key, attempt)
  try { storage?.setItem(key, JSON.stringify(attempt)) } catch { /* Vẫn retry ổn định trong phiên hiện tại nếu storage bị chặn. */ }
  return { orderId: attempt.orderId, createdAt: attempt.createdAt }
}

export function clearCheckoutAttempt(userId: number | null, orderId: string, storage: KeyValueStorage | undefined = getBrowserStorage()): void {
  const key = attemptKey(userId)
  if (attempts.get(key)?.orderId === orderId) attempts.delete(key)
  const saved = readJson(key, storage)
  if (typeof saved !== 'object' || saved === null || !('orderId' in saved) || saved.orderId !== orderId) return
  try {
    if (storage?.removeItem) storage.removeItem(key)
    else storage?.setItem(key, 'null')
  } catch { /* Không làm gián đoạn kết quả đặt hàng đã được API xác nhận. */ }
}
