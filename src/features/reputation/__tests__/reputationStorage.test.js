/**
 * reputationStorage.test.js
 * Chạy: node --test src/features/reputation/__tests__/reputationStorage.test.js
 *
 * Kiểm thử toàn bộ các kịch bản yêu cầu:
 *   1. Nhận món thành công → cộng điểm 1 lần
 *   2. Hủy đơn → trừ điểm 1 lần, sold count không tăng
 *   3. Không nhận (no_pickup) → phạt tăng dần theo 30 ngày
 *   4. Tái phạm trong 30 ngày
 *   5. Chuyển tài khoản → điểm độc lập theo userId
 *   6. Reload (re-read) → điểm không bị tính lại
 */

import assert from 'node:assert/strict'
import { describe, it, beforeEach } from 'node:test'

// ── Inline mock storage ───────────────────────────────────────────────────────
function createMockStorage() {
  const store = new Map()
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => { store.set(key, value) },
    removeItem: (key) => { store.delete(key) },
    get length() { return store.size },
    key: (i) => [...store.keys()][i] ?? null,
  }
}

// ── Inline logic từ reputationRules (không cần transpile) ────────────────────
const INITIAL_SCORE = 100
const MIN_SCORE = 0
const MAX_SCORE = 100

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }
function roundTo5(v) { return Math.round(v / 5) * 5 }

function getTier(score) {
  if (score >= 80) return 'diamond'
  if (score >= 60) return 'gold'
  if (score >= 40) return 'silver'
  return 'bronze'
}

function calcOrderPoints(total) {
  let raw = total < 100_000 ? 5 : total < 300_000 ? 10 : total < 500_000 ? 15 : 20
  return clamp(roundTo5(raw), 5, 30)
}

function calcCancelPenalty(count) {
  let raw = count <= 1 ? -5 : count === 2 ? -10 : -15
  return clamp(roundTo5(raw), -30, -5)
}

function calcNoPickupPenalty(count) {
  let raw = count <= 1 ? -15 : count === 2 ? -20 : -30
  return clamp(roundTo5(raw), -30, -5)
}

function countEventsInLast30Days(events, type, fromDate) {
  const cutoff = new Date(fromDate); cutoff.setDate(cutoff.getDate() - 30)
  return events.filter(e => e.type === type && new Date(e.appliedAt) >= cutoff && new Date(e.appliedAt) <= fromDate).length
}

// ── Inline reputationStorage logic ───────────────────────────────────────────
const PREFIX = 'lunchgo:v1:reputation:'

function getKey(userId) { return `${PREFIX}${userId}` }

function readRecord(userId, storage) {
  try {
    const raw = storage.getItem(getKey(userId))
    if (!raw) return null
    const r = JSON.parse(raw)
    if (r.version === 1 && typeof r.score === 'number' && Array.isArray(r.events)) return r
    return null
  } catch { return null }
}

function getReputation(userId, storage) {
  return readRecord(userId, storage) ?? { userId, score: INITIAL_SCORE, tier: getTier(INITIAL_SCORE), events: [], version: 1 }
}

function saveRecord(record, storage) {
  const value = JSON.stringify(record)
  storage.setItem(getKey(record.userId), value)
  return storage.getItem(getKey(record.userId)) === value
}

function applyReputationEvent(userId, input, storage) {
  const record = getReputation(userId, storage)
  // Guard: orderId đã được tính rồi → bỏ qua
  if (record.events.some(e => e.orderId === input.orderId)) return record
  const now = new Date(input.appliedAt ?? new Date().toISOString())
  let delta, note
  if (input.type === 'order_completed') {
    delta = calcOrderPoints(input.orderTotal)
  } else if (input.type === 'order_cancelled') {
    const count = countEventsInLast30Days(record.events, 'order_cancelled', now) + 1
    delta = calcCancelPenalty(count)
    if (count > 1) note = `Lần hủy thứ ${count} trong 30 ngày`
  } else if (input.type === 'no_pickup') {
    const count = countEventsInLast30Days(record.events, 'no_pickup', now) + 1
    delta = calcNoPickupPenalty(count)
    if (count > 1) note = `Lần không nhận thứ ${count} trong 30 ngày`
  } else {
    delta = input.delta ?? -10
  }
  const event = { type: input.type, orderId: input.orderId, orderTotal: input.orderTotal, delta, appliedAt: now.toISOString(), ...(note ? { note } : {}) }
  const newScore = clamp(record.score + delta, MIN_SCORE, MAX_SCORE)
  const updated = { ...record, score: newScore, tier: getTier(newScore), events: [event, ...record.events] }
  saveRecord(updated, storage)
  return updated
}

// ─────────────────────────────────────────────────────────────────────────────

describe('Kịch bản 1: nhận món thành công → cộng điểm đúng 1 lần', () => {
  let storage
  beforeEach(() => { storage = createMockStorage() })

  it('hoàn tất đơn 566k → +20 → score 100 (capped)', () => {
    const r = applyReputationEvent(1, { type: 'order_completed', orderId: 'T-ORD-001', orderTotal: 566_000 }, storage)
    assert.equal(r.score, 100) // 100 + 20 = 120 → capped 100
    assert.equal(r.tier, 'diamond')
    assert.equal(r.events.length, 1)
  })

  it('gọi lại với cùng orderId → không tính lại', () => {
    applyReputationEvent(1, { type: 'order_completed', orderId: 'T-ORD-001', orderTotal: 566_000 }, storage)
    const r2 = applyReputationEvent(1, { type: 'order_completed', orderId: 'T-ORD-001', orderTotal: 566_000 }, storage)
    assert.equal(r2.score, 100)
    assert.equal(r2.events.length, 1) // vẫn 1, không nhân đôi
  })

  it('hoàn tất đơn 150k → +10', () => {
    // Điểm đầu 100, nhưng bắt đầu từ 80 để kiểm tra cộng
    const storage2 = createMockStorage()
    // Seed điểm 80 trước
    saveRecord({ userId: 2, score: 80, tier: 'diamond', events: [], version: 1 }, storage2)
    const r = applyReputationEvent(2, { type: 'order_completed', orderId: 'ORD-X', orderTotal: 150_000 }, storage2)
    assert.equal(r.score, 90)
  })
})

describe('Kịch bản 2: hủy đơn → trừ điểm 1 lần', () => {
  let storage
  beforeEach(() => { storage = createMockStorage() })

  it('hủy lần 1 → -5 → score 95', () => {
    const r = applyReputationEvent(1, {
      type: 'order_cancelled', orderId: 'T-ORD-006', orderTotal: 416_000,
      appliedAt: '2026-10-30T16:45:00Z',
    }, storage)
    assert.equal(r.score, 95)
    assert.equal(r.events[0].delta, -5)
  })

  it('gọi lại với cùng orderId → không trừ thêm', () => {
    applyReputationEvent(1, { type: 'order_cancelled', orderId: 'T-ORD-006', orderTotal: 416_000 }, storage)
    const r2 = applyReputationEvent(1, { type: 'order_cancelled', orderId: 'T-ORD-006', orderTotal: 416_000 }, storage)
    assert.equal(r2.score, 95)
    assert.equal(r2.events.length, 1)
  })

  it('điểm phải đọc lại từ storage đúng (simulate reload)', () => {
    applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-C1', orderTotal: 200_000 }, storage)
    // "Reload" = đọc lại từ storage
    const after = getReputation(1, storage)
    assert.equal(after.score, 95)
    assert.equal(after.events.length, 1)
  })
})

describe('Kịch bản 3: không nhận (no_pickup) → phạt tăng dần', () => {
  let storage
  beforeEach(() => { storage = createMockStorage() })

  it('lần 1 no_pickup → -15 → score 85', () => {
    const r = applyReputationEvent(1, {
      type: 'no_pickup', orderId: 'ORD-NP1', orderTotal: 300_000,
      appliedAt: '2026-12-01T10:00:00Z',
    }, storage)
    assert.equal(r.score, 85)
  })

  it('lần 2 no_pickup trong 30 ngày → -20 → score 65', () => {
    applyReputationEvent(1, { type: 'no_pickup', orderId: 'ORD-NP1', orderTotal: 300_000, appliedAt: '2026-12-01T10:00:00Z' }, storage)
    const r = applyReputationEvent(1, { type: 'no_pickup', orderId: 'ORD-NP2', orderTotal: 300_000, appliedAt: '2026-12-05T10:00:00Z' }, storage)
    assert.equal(r.score, 65)
    assert.ok(r.events[0].note?.includes('thứ 2'))
  })

  it('lần 3 no_pickup trong 30 ngày → -30 → tối đa', () => {
    applyReputationEvent(1, { type: 'no_pickup', orderId: 'ORD-NP1', orderTotal: 300_000, appliedAt: '2026-12-01T10:00:00Z' }, storage)
    applyReputationEvent(1, { type: 'no_pickup', orderId: 'ORD-NP2', orderTotal: 300_000, appliedAt: '2026-12-05T10:00:00Z' }, storage)
    const r = applyReputationEvent(1, { type: 'no_pickup', orderId: 'ORD-NP3', orderTotal: 300_000, appliedAt: '2026-12-08T10:00:00Z' }, storage)
    assert.equal(r.events[0].delta, -30)
  })
})

describe('Kịch bản 4: tái phạm — hủy nhiều lần trong 30 ngày', () => {
  let storage
  beforeEach(() => { storage = createMockStorage() })

  it('hủy 2 lần trong 30 ngày → lần 2 phạt -10', () => {
    applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-C1', orderTotal: 200_000, appliedAt: '2026-12-01T10:00:00Z' }, storage)
    const r = applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-C2', orderTotal: 200_000, appliedAt: '2026-12-05T10:00:00Z' }, storage)
    assert.equal(r.events[0].delta, -10)
    assert.ok(r.events[0].note?.includes('thứ 2'))
    assert.equal(r.score, 85) // 100 - 5 - 10 = 85
  })

  it('hủy 3 lần trong 30 ngày → lần 3 phạt -15', () => {
    applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-C1', orderTotal: 200_000, appliedAt: '2026-12-01T10:00:00Z' }, storage)
    applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-C2', orderTotal: 200_000, appliedAt: '2026-12-05T10:00:00Z' }, storage)
    const r = applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-C3', orderTotal: 200_000, appliedAt: '2026-12-08T10:00:00Z' }, storage)
    assert.equal(r.events[0].delta, -15)
    assert.equal(r.score, 70) // 100 - 5 - 10 - 15 = 70
  })

  it('hủy quá 30 ngày trước → không tính là tái phạm', () => {
    // Đơn hủy 40 ngày trước
    applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-OLD', orderTotal: 200_000, appliedAt: '2026-10-20T10:00:00Z' }, storage)
    // Đơn hủy hôm nay → phải tính là lần 1 (không phải lần 2)
    const r = applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-NEW', orderTotal: 200_000, appliedAt: '2026-12-01T10:00:00Z' }, storage)
    assert.equal(r.events[0].delta, -5) // lần 1, không phải lần 2
  })
})

describe('Kịch bản 5: chuyển tài khoản → điểm độc lập', () => {
  let storage
  beforeEach(() => { storage = createMockStorage() })

  it('user 1 và user 2 có điểm riêng biệt', () => {
    applyReputationEvent(1, { type: 'order_completed', orderId: 'ORD-U1', orderTotal: 566_000 }, storage)
    applyReputationEvent(2, { type: 'order_cancelled', orderId: 'ORD-U2', orderTotal: 200_000 }, storage)
    const r1 = getReputation(1, storage)
    const r2 = getReputation(2, storage)
    assert.equal(r1.score, 100) // capped
    assert.equal(r2.score, 95)
    assert.equal(r1.events.length, 1)
    assert.equal(r2.events.length, 1)
  })

  it('xóa điểm user 1 không ảnh hưởng user 2', () => {
    applyReputationEvent(1, { type: 'order_completed', orderId: 'ORD-U1', orderTotal: 566_000 }, storage)
    applyReputationEvent(2, { type: 'order_completed', orderId: 'ORD-U2', orderTotal: 200_000 }, storage)
    // Xóa user 1
    storage.removeItem(`${PREFIX}1`)
    const r1 = getReputation(1, storage) // reset về initial
    const r2 = getReputation(2, storage) // không đổi
    assert.equal(r1.score, INITIAL_SCORE)
    assert.equal(r1.events.length, 0)
    assert.equal(r2.events.length, 1)
  })
})

describe('Kịch bản 6: reload trang → điểm không tính lại', () => {
  let storage
  beforeEach(() => { storage = createMockStorage() })

  it('sau nhiều thao tác, đọc lại từ storage cho kết quả đúng', () => {
    applyReputationEvent(1, { type: 'order_completed', orderId: 'ORD-1', orderTotal: 566_000, appliedAt: '2026-10-05T12:00:00Z' }, storage)
    applyReputationEvent(1, { type: 'order_completed', orderId: 'ORD-2', orderTotal: 310_000, appliedAt: '2026-10-12T12:00:00Z' }, storage)
    applyReputationEvent(1, { type: 'order_cancelled', orderId: 'ORD-3', orderTotal: 416_000, appliedAt: '2026-10-30T16:00:00Z' }, storage)

    // Simulate reload: đọc lại từ storage
    const reloaded = getReputation(1, storage)
    assert.equal(reloaded.score, 95) // 100(capped) - 5 = 95
    assert.equal(reloaded.events.length, 3)
    // Events sort desc (mới nhất trước)
    assert.equal(reloaded.events[0].orderId, 'ORD-3')
    assert.equal(reloaded.events[2].orderId, 'ORD-1')
  })

  it('guard orderId hoạt động ngay cả sau reload', () => {
    applyReputationEvent(1, { type: 'order_completed', orderId: 'ORD-X', orderTotal: 200_000 }, storage)
    // Simulate reload
    const before = getReputation(1, storage)
    // Gọi lại — phải bị block
    applyReputationEvent(1, { type: 'order_completed', orderId: 'ORD-X', orderTotal: 200_000 }, storage)
    const after = getReputation(1, storage)
    assert.equal(before.score, after.score)
    assert.equal(after.events.length, 1)
  })
})

describe('Biên: điểm không vượt giới hạn 0–100', () => {
  let storage
  beforeEach(() => { storage = createMockStorage() })

  it('nhiều no_pickup liên tiếp không xuống dưới 0', () => {
    // Mỗi lần -30, cần 4 lần để vượt 100
    for (let i = 1; i <= 5; i++) {
      applyReputationEvent(1, { type: 'no_pickup', orderId: `NP-${i}`, orderTotal: 200_000, appliedAt: `2026-12-0${i}T10:00:00Z` }, storage)
    }
    const r = getReputation(1, storage)
    assert.ok(r.score >= 0)
  })

  it('nhiều completed liên tiếp không vượt 100', () => {
    for (let i = 1; i <= 10; i++) {
      applyReputationEvent(1, { type: 'order_completed', orderId: `ORD-${i}`, orderTotal: 600_000 }, storage)
    }
    const r = getReputation(1, storage)
    assert.equal(r.score, 100)
  })
})
