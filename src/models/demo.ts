export type DemoDataOwner = 'person1' | 'person2' | 'person3'

export interface DemoSeedMetadata {
  source: 'lunchgo-demo'
  owner: DemoDataOwner
  version: number
  /** Đơn seed đã được người dùng đổi trạng thái hoặc có đánh giá phải giữ trong lịch sử. */
  userModified?: boolean
}

/** IDs from retired account scenarios, not orders placed through Checkout. */
export function isLegacySampleOrderId(value: unknown): boolean {
  return typeof value === 'string' && (
    /^T-ORD-00[1-6]$/.test(value) ||
    /^DEMO-PERSON[123]-V\d+-U\d+-[A-Z0-9][A-Z0-9_-]*$/.test(value)
  )
}

export function isLegacySampleOrder(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false
  const order = value as { orderId?: unknown; demoSeed?: { source?: unknown } }
  return order.demoSeed?.source === 'lunchgo-demo' || isLegacySampleOrderId(order.orderId)
}

/** Chỉ nhận diện các ID từng được ứng dụng cung cấp, không suy đoán theo tên tác giả. */
export const LEGACY_DEMO_REVIEW_IDS = new Set([
  'SAMPLE-001', 'SAMPLE-002', 'SAMPLE-003', 'SAMPLE-004', 'SAMPLE-005',
])
