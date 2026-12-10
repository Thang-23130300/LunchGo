import type { DemoDataOwner, DemoSeedMetadata, DemoOrderStateHistory, Order, Review } from '@/models'

/** Nhận xét lịch sử công khai, độc lập với đánh giá người dùng đang đăng nhập gửi. */
export interface DemoReview extends Omit<Review, 'userId' | 'orderId'> {
  demoSeed: DemoSeedMetadata
}

export interface DemoProductStat {
  productId: string
  /** Chưa bao gồm số lượng trong các đơn được khởi tạo bởi bộ dữ liệu này. */
  baseSoldCount: number
}

export interface DemoOrderTemplate extends Omit<Order, 'orderId' | 'userId' | 'customer'> {
  templateId: string
  deliveryAddress: string
  note?: string
  useAccountAddress?: boolean
  demoSeed: DemoSeedMetadata
}

export interface DemoDataSet {
  owner: DemoDataOwner
  version: number
  enabled: boolean
  productIds: string[]
  productStats: DemoProductStat[]
  reviews: DemoReview[]
  orders: DemoOrderTemplate[]
  legacyOrderStates?: DemoOrderStateHistory
}
