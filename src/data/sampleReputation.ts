/**
 * sampleReputation.ts – Seed dữ liệu điểm uy tín cho Tiến (Người 3).
 *
 * Mục đích: tạo lịch sử điểm để kiểm thử UI AccountProfilePage mà không cần
 *           thực hiện thủ công từng thao tác đặt/hủy đơn.
 *
 * Cách dùng: gọi seedSampleReputation(userId) sau khi xác thực thành công,
 *            cùng chỗ gọi seedSampleOrders.
 *
 * Các kịch bản được seed:
 *   1. T-ORD-001: đơn hoàn tất 566k → +20 → score 100 (capped)
 *   2. T-ORD-002: đơn hoàn tất 310.5k → +15 → score 100 (capped)
 *   3. T-ORD-006: hủy đơn lần 1 → -5 → score 95
 *   → Kết quả: 95 điểm, hạng Kim cương
 */

import { getBrowserStorage, type KeyValueStorage } from '@/utils/safeStorage'
import { applyReputationEvent, getReputation } from '@/features/reputation/reputationStorage'

const SEED_VERSION_KEY = 'lunchgo:seed:reputation:tien'
const SEED_VERSION = 'T-REP-v1'

/**
 * Nạp lịch sử điểm mẫu cho userId.
 * Chỉ chạy một lần – bỏ qua nếu seed version đã tồn tại.
 */
export function seedSampleReputation(
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): boolean {
  if (!storage || !Number.isSafeInteger(userId) || userId <= 0) return false

  // Kiểm tra đã seed chưa
  const existing = storage.getItem(SEED_VERSION_KEY)
  if (existing === `${SEED_VERSION}:${userId}`) return true

  // Kiểm tra nếu đã có events (người dùng thực sự đã có lịch sử) → không ghi đè
  const current = getReputation(userId, storage)
  if (current.events.length > 0) {
    storage.setItem(SEED_VERSION_KEY, `${SEED_VERSION}:${userId}`)
    return true
  }

  // Seed theo thứ tự thời gian (cũ → mới)
  const events: Array<Parameters<typeof applyReputationEvent>[1]> = [
    {
      type: 'order_completed',
      orderId: 'T-ORD-001',
      orderTotal: 566_000,
      appliedAt: '2026-10-05T12:15:00.000Z',
      note: 'Gỏi cuốn tôm thịt + Bánh xèo + Salad cá ngừ',
    },
    {
      type: 'order_completed',
      orderId: 'T-ORD-002',
      orderTotal: 310_500,
      appliedAt: '2026-10-12T13:00:00.000Z',
    },
    {
      type: 'order_completed',
      orderId: 'T-ORD-003',
      orderTotal: 485_000,
      appliedAt: '2026-10-20T12:45:00.000Z',
    },
    {
      type: 'order_cancelled',
      orderId: 'T-ORD-006',
      orderTotal: 416_000,
      appliedAt: '2026-10-30T16:45:00.000Z',
    },
  ]

  for (const event of events) {
    applyReputationEvent(userId, event, storage)
  }

  storage.setItem(SEED_VERSION_KEY, `${SEED_VERSION}:${userId}`)
  return true
}
