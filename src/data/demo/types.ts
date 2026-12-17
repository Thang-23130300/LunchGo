import type { DemoDataOwner, DemoSeedMetadata, Review } from '@/models'

/** Nhận xét lịch sử công khai, độc lập với đánh giá người dùng đang đăng nhập gửi. */
export interface DemoReview extends Omit<Review, 'userId' | 'orderId'> {
  demoSeed: DemoSeedMetadata
}

export interface DemoProductStat {
  productId: string
  /** Lượt mua nền công khai của sản phẩm. */
  baseSoldCount: number
}

export interface DemoDataSet {
  owner: DemoDataOwner
  version: number
  enabled: boolean
  productIds: string[]
  productStats: DemoProductStat[]
  reviews: DemoReview[]
}
