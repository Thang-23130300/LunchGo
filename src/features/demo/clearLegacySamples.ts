import type { ReputationEvent, ReputationRecord } from '@/models/reputation'
import { isLegacySampleOrder, isLegacySampleOrderId, LEGACY_DEMO_REVIEW_IDS } from '@/models/demo'
import { applyEvent, calcCancelPenalty, calcNoPickupPenalty, calcOrderPoints, countEventsInLast30Days, createInitialRecord } from '@/features/reputation/reputationRules'
import { getBrowserStorage, readJson, writeJson, type KeyValueStorage } from '@/utils/safeStorage'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Remove only retired automatic scenarios; preserve Checkout orders and their real score events. */
export function clearLegacySamples(storage: KeyValueStorage | undefined = getBrowserStorage()): boolean {
  if (!storage) return false
  try {
    const keys = new Set(['lunchgo:v1:orders', 'lunchgo:v1:reviews', 'lunchgo:seed:reputation:tien', 'lunchgo:seed:orders:tien'])
    for (let i = 0; i < (storage.length ?? 0); i++) {
      const key = storage.key?.(i)
      if (key) keys.add(key)
    }
    const removedOrders = new Set<string>()
    const identity = (userId: unknown, orderId: unknown) => JSON.stringify([userId, orderId])
    let saved = true
    let changed = false
    function save(key: string, value: unknown) {
      saved = writeJson(key, value, storage) && storage?.getItem(key) === JSON.stringify(value) && saved
      changed = true
    }

    for (const key of keys) {
      if (!/^lunchgo:v1:orders(?::(?:guest|[1-9]\d*))?$/.test(key)) continue
      const data = readJson(key, storage)
      if (!isRecord(data) || !Array.isArray(data.orders)) continue
      const orders = data.orders.filter((order: unknown) => {
        if (!isLegacySampleOrder(order)) return true
        if (isRecord(order)) removedOrders.add(identity(order.userId, order.orderId))
        return false
      })
      if (orders.length !== data.orders.length) save(key, { ...data, orders })
    }

    const reviewsKey = 'lunchgo:v1:reviews'
    const reviewsData = readJson(reviewsKey, storage)
    if (isRecord(reviewsData) && Array.isArray(reviewsData.reviews)) {
      const reviews = reviewsData.reviews.filter((review: unknown) => !isRecord(review) || (
        !LEGACY_DEMO_REVIEW_IDS.has(String(review.id)) && !isLegacySampleOrderId(review.orderId) &&
        !removedOrders.has(identity(review.userId, review.orderId))
      ))
      if (reviews.length !== reviewsData.reviews.length) save(reviewsKey, { ...reviewsData, reviews })
    }

    for (const key of keys) {
      if (/^lunchgo:v1:reputation:[1-9]\d*$/.test(key)) {
        const raw = readJson(key, storage)
        if (!isRecord(raw) || !Array.isArray(raw.events) || !Number.isSafeInteger(raw.userId) ||
            key !== `lunchgo:v1:reputation:${raw.userId}`) continue
        const events = raw.events.filter((event: unknown) => !isRecord(event) || (
          !isLegacySampleOrderId(event.orderId) && !removedOrders.has(identity(raw.userId, event.orderId))
        )) as ReputationEvent[]
        if (events.length === raw.events.length) continue
        // Recalculate cancel/no-pickup counts without the removed sample events.
        let record: ReputationRecord = createInitialRecord(raw.userId as number)
        if (Array.isArray(raw.perfectMonths)) record.perfectMonths = raw.perfectMonths as ReputationRecord['perfectMonths']
        for (const event of [...events].reverse().sort((a, b) => Date.parse(a.appliedAt) - Date.parse(b.appliedAt))) {
          const date = new Date(event.appliedAt)
          const delta = event.type === 'order_completed' ? calcOrderPoints(event.orderTotal)
            : event.type === 'order_cancelled' ? calcCancelPenalty(countEventsInLast30Days(record.events, event.type, date) + 1)
            : event.type === 'no_pickup' ? calcNoPickupPenalty(countEventsInLast30Days(record.events, event.type, date) + 1)
            : event.delta
          record = applyEvent(record, { ...event, delta })
        }
        save(key, record)
      }
      if (key.startsWith('lunchgo:v1:demo:') || /^lunchgo:seed:(?:orders|reputation):tien(?::\d+)?$/.test(key)) {
        if (storage.getItem(key) !== null) {
          if (storage.removeItem) storage.removeItem(key)
          else storage.setItem(key, 'null')
          changed = true
        }
      }
    }
    if (changed && typeof window !== 'undefined') {
      for (const event of ['lunchgo:orders-changed', 'lunchgo:reputation-changed', 'lunchgo:reviews-changed']) window.dispatchEvent(new Event(event))
    }
    return saved
  } catch { return false }
}
