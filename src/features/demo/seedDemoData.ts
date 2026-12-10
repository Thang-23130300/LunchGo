import { activeDemoDataSets, createDemoOrders } from '@/data/demo'
import { getOrdersByUserId, installDemoOrders } from '@/features/orders/orderStorage'
import type { UserProfile } from '@/models'
import { LEGACY_DEMO_REVIEW_IDS } from '@/models/demo'
import { getBrowserStorage, readJson, type KeyValueStorage } from '@/utils/safeStorage'

export function demoSeedKey(owner: string, userId: number): string {
  return `lunchgo:v1:demo:${owner}:${userId}`
}

/** Có thể gọi lại; ID cố định bảo vệ cả trường hợp lưu đơn được nhưng lưu marker thất bại. */
export function seedDemoDataForUser(user: UserProfile, storage: KeyValueStorage | undefined = getBrowserStorage()): boolean {
  if (!storage || !Number.isSafeInteger(user.id) || user.id <= 0) return false
  const reviewsKey = 'lunchgo:v1:reviews'
  const savedReviews = readJson(reviewsKey, storage)
  if (typeof savedReviews === 'object' && savedReviews !== null && 'version' in savedReviews &&
      savedReviews.version === 1 && 'reviews' in savedReviews && Array.isArray(savedReviews.reviews)) {
    const retained = savedReviews.reviews.filter((review: unknown) => typeof review !== 'object' || review === null ||
      !('id' in review) || typeof review.id !== 'string' || !LEGACY_DEMO_REVIEW_IDS.has(review.id))
    if (retained.length !== savedReviews.reviews.length) {
      try {
        const value = JSON.stringify({ ...savedReviews, reviews: retained })
        storage.setItem(reviewsKey, value)
        if (storage.getItem(reviewsKey) !== value) return false
      } catch { return false }
    }
  }
  for (const data of activeDemoDataSets) {
    const key = demoSeedKey(data.owner, user.id)
    const saved = readJson(key, storage)
    const installedVersion = typeof saved === 'object' && saved !== null && 'version' in saved &&
      typeof saved.version === 'number' && Number.isSafeInteger(saved.version) && saved.version > 0 ? saved.version : 0
    if (installedVersion > data.version) continue
    const orders = createDemoOrders(data, user, storage)
    if (installedVersion === data.version) {
      const existing = new Map(getOrdersByUserId(user.id, storage).map((order) => [order.orderId, order]))
      if (orders.every((order) => existing.get(order.orderId)?.demoSeed?.owner === data.owner &&
          existing.get(order.orderId)?.demoSeed?.version === data.version)) continue
    }
    if (!installDemoOrders(user.id, { source: 'lunchgo-demo', owner: data.owner, version: data.version }, orders, storage, data.legacyOrderStates)) return false
    try {
      const value = JSON.stringify({ version: data.version })
      storage.setItem(key, value)
      if (storage.getItem(key) !== value) return false
    } catch { return false }
  }
  return true
}
