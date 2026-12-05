export type DemoDataOwner = 'person1' | 'person2' | 'person3'

export interface DemoSeedMetadata {
  source: 'lunchgo-demo'
  owner: DemoDataOwner
  version: number
  /** Đơn seed đã được người dùng đổi trạng thái hoặc có đánh giá phải giữ trong lịch sử. */
  userModified?: boolean
}

export type DemoOrderStateHistory = Record<string, Record<string, 'placed' | 'completed' | 'cancelled'>>

/** Chỉ nhận diện các ID từng được ứng dụng cung cấp, không suy đoán theo tên tác giả. */
export const LEGACY_DEMO_REVIEW_IDS = new Set([
  'SAMPLE-001', 'SAMPLE-002', 'SAMPLE-003', 'SAMPLE-004', 'SAMPLE-005',
])
