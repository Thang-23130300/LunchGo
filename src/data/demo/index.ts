import person1 from './person1.json'
import person2 from './person2.json'
import person3 from './person3.json'
import type { DemoDataSet, DemoReview } from './types'

export type { DemoDataSet, DemoReview, DemoProductStat } from './types'

// data:check kiểm tra JSON và các quan hệ với catalog trước khi bàn giao.
export const demoDataSets = [person1, person2, person3] as DemoDataSet[]
export const activeDemoDataSets = demoDataSets.filter((data) => data.enabled)
export const demoReviews: DemoReview[] = activeDemoDataSets.flatMap((data) => data.reviews)

export function getDemoReviews(productId: string): DemoReview[] {
  return demoReviews.filter((review) => review.productId === productId)
}
