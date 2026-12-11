/**
 * pickupCode.ts – Mã nhận món cho đơn Click & Collect.
 *
 * Mã được suy sinh tất định (deterministic) từ mã đơn hàng, nên:
 *   - Không cần thay đổi model, db.json hay luồng Checkout.
 *   - Đơn cũ và đơn API đều hiển thị được cùng một mã.
 *   - Cùng orderId luôn cho cùng mã trên mọi thiết bị (không cần đồng bộ thêm).
 *
 * Định dạng: 6 ký tự A–Z/2–9 (bỏ 0, 1, O, I để tránh đọc nhầm).
 */

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const PICKUP_CODE_LENGTH = 6

/** Hash FNV-1a 32-bit – nhỏ, nhanh và đủ ổn định cho mã hiển thị. */
function hashOrderId(orderId: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < orderId.length; i++) {
    hash ^= orderId.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash >>> 0
}

/** Mã nhận món 6 ký tự, cố định theo orderId. */
export function getPickupCode(orderId: string): string {
  if (typeof orderId !== 'string' || orderId.length === 0) return ''
  let hash = hashOrderId(orderId)
  let code = ''
  for (let i = 0; i < PICKUP_CODE_LENGTH; i++) {
    code += CODE_ALPHABET[hash % CODE_ALPHABET.length]
    hash = Math.floor(hash / CODE_ALPHABET.length) + 0x9e3779b9
    hash = hash >>> 0
  }
  return code
}

/** Định dạng hiển thị: XXX-XXX cho dễ đọc. */
export function formatPickupCode(orderId: string): string {
  const code = getPickupCode(orderId)
  return code ? `${code.slice(0, 3)}-${code.slice(3)}` : ''
}
