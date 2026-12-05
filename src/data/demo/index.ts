import person1 from './person1.json'
import person2 from './person2.json'
import person3 from './person3.json'
import type { DemoDataSet, DemoReview } from './types'
import type { Order, UserProfile } from '@/models'
import type { KeyValueStorage } from '@/utils/safeStorage'
import { getAccountContact } from '@/features/account/accountProfile'

export type { DemoDataSet, DemoReview, DemoOrderTemplate, DemoProductStat } from './types'

// data:check kiểm tra JSON và các quan hệ với catalog trước khi bàn giao.
export const demoDataSets = [person1, person2, person3] as DemoDataSet[]
export const activeDemoDataSets = demoDataSets.filter((data) => data.enabled)
export const demoReviews: DemoReview[] = activeDemoDataSets.flatMap((data) => data.reviews)

export function getDemoReviews(productId: string): DemoReview[] {
  return demoReviews.filter((review) => review.productId === productId)
}

export function createDemoOrders(data: DemoDataSet, user: UserProfile, storage?: KeyValueStorage): Order[] {
  const contact = getAccountContact(user, storage)
  return data.orders.map(({ templateId, deliveryAddress, note, useAccountAddress, ...template }) => ({
    ...template,
    orderId: `DEMO-${data.owner.toUpperCase()}-V${data.version}-U${user.id}-${templateId}`,
    userId: user.id,
    customer: {
      customerName: `${user.firstName} ${user.lastName}`.trim() || user.username,
      phone: contact.phone || '0901234567',
      address: (useAccountAddress ? contact.address : '') || deliveryAddress,
      ...(note ? { note } : {}),
    },
  }))
}
