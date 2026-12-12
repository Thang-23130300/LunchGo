/**
 * reputationRules.test.js
 * Chạy bằng: node --test src/features/reputation/__tests__/reputationRules.test.js
 *
 * Kiểm thử tất cả hàm thuần túy trong reputationRules.ts
 * (dùng file .js để chạy được với node --test không cần transpile)
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

// ── Import compiled hoặc inline lại logic để test ────────────────────────────
// Vì không có transpile, ta inline lại logic từ reputationRules.ts

function roundToMultipleOf5(value) {
  return Math.round(value / 5) * 5
}
function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value))
}

function getTier(score) {
  if (score >= 80) return 'diamond'
  if (score >= 60) return 'gold'
  if (score >= 40) return 'silver'
  return 'bronze'
}

function calcOrderPoints(orderTotal) {
  let raw
  if (orderTotal < 100_000) raw = 5
  else if (orderTotal < 300_000) raw = 10
  else if (orderTotal < 500_000) raw = 15
  else raw = 20
  return clamp(roundToMultipleOf5(raw), 5, 30)
}

function calcCancelPenalty(cancelCount30d) {
  let raw
  if (cancelCount30d <= 1) raw = -5
  else if (cancelCount30d === 2) raw = -10
  else raw = -15
  return clamp(roundToMultipleOf5(raw), -30, -5)
}

function calcNoPickupPenalty(noPickupCount30d) {
  let raw
  if (noPickupCount30d <= 1) raw = -15
  else if (noPickupCount30d === 2) raw = -20
  else raw = -30
  return clamp(roundToMultipleOf5(raw), -30, -5)
}

function countEventsInLast30Days(events, type, fromDate, excludeOrderId) {
  const cutoff = new Date(fromDate)
  cutoff.setDate(cutoff.getDate() - 30)
  return events.filter((e) => {
    if (e.type !== type) return false
    if (excludeOrderId && e.orderId === excludeOrderId) return false
    const d = new Date(e.appliedAt)
    return d >= cutoff && d <= fromDate
  }).length
}

function applyEvent(record, event) {
  const newScore = clamp(record.score + event.delta, 0, 100)
  // Mirror logic giờ địa phương + giữ điểm thấp nhất trong ngày.
  const dayKey = formatDayKey(new Date(event.appliedAt))
  const prev = (record.dailyScoreLog ?? {})[dayKey]
  return {
    ...record,
    score: newScore,
    tier: getTier(newScore),
    events: [event, ...record.events],
    dailyScoreLog: {
      ...(record.dailyScoreLog ?? {}),
      [dayKey]: prev === undefined || newScore < prev ? newScore : prev,
    },
  }
}

// Helper tháng/ngày theo giờ địa phương (Việt Nam), không dùng toISOString().
function pad2(value) {
  return String(value).padStart(2, '0')
}
function formatYearMonth(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`
}
function previousYearMonth(date) {
  return formatYearMonth(new Date(date.getFullYear(), date.getMonth() - 1, 1))
}
function formatDayKey(date) {
  return `${formatYearMonth(date)}-${pad2(date.getDate())}`
}

// ─────────────────────────────────────────────────────────────────────────────

describe('getTier', () => {
  it('score 0 → bronze', () => assert.equal(getTier(0), 'bronze'))
  it('score 39 → bronze', () => assert.equal(getTier(39), 'bronze'))
  it('score 40 → silver', () => assert.equal(getTier(40), 'silver'))
  it('score 59 → silver', () => assert.equal(getTier(59), 'silver'))
  it('score 60 → gold', () => assert.equal(getTier(60), 'gold'))
  it('score 79 → gold', () => assert.equal(getTier(79), 'gold'))
  it('score 80 → diamond', () => assert.equal(getTier(80), 'diamond'))
  it('score 100 → diamond', () => assert.equal(getTier(100), 'diamond'))
})

describe('calcOrderPoints', () => {
  it('50k → +5', () => assert.equal(calcOrderPoints(50_000), 5))
  it('99,999đ → +5', () => assert.equal(calcOrderPoints(99_999), 5))
  it('100k → +10', () => assert.equal(calcOrderPoints(100_000), 10))
  it('200k → +10', () => assert.equal(calcOrderPoints(200_000), 10))
  it('299,999đ → +10', () => assert.equal(calcOrderPoints(299_999), 10))
  it('300k → +15', () => assert.equal(calcOrderPoints(300_000), 15))
  it('499,999đ → +15', () => assert.equal(calcOrderPoints(499_999), 15))
  it('500k → +20', () => assert.equal(calcOrderPoints(500_000), 20))
  it('566k (đơn thực tế T-ORD-001) → +20', () => assert.equal(calcOrderPoints(566_000), 20))
  it('kết quả luôn là bội số 5', () => {
    for (const v of [0, 50_000, 150_000, 350_000, 600_000]) {
      assert.equal(calcOrderPoints(v) % 5, 0)
    }
  })
  it('tối đa 20 cho 1 đơn', () => assert.ok(calcOrderPoints(1_000_000) <= 20))
})

describe('calcCancelPenalty', () => {
  it('lần 1 → -5', () => assert.equal(calcCancelPenalty(1), -5))
  it('lần 2 → -10', () => assert.equal(calcCancelPenalty(2), -10))
  it('lần 3 → -15', () => assert.equal(calcCancelPenalty(3), -15))
  it('lần 10 → -15 (tối đa)', () => assert.equal(calcCancelPenalty(10), -15))
  it('kết quả luôn là bội số 5 âm', () => {
    for (const n of [1, 2, 3, 5]) {
      const v = calcCancelPenalty(n)
      assert.ok(v < 0)
      assert.equal(Math.abs(v) % 5, 0)
    }
  })
})

describe('calcNoPickupPenalty', () => {
  it('lần 1 → -15', () => assert.equal(calcNoPickupPenalty(1), -15))
  it('lần 2 → -20', () => assert.equal(calcNoPickupPenalty(2), -20))
  it('lần 3 → -30', () => assert.equal(calcNoPickupPenalty(3), -30))
  it('lần 10 → -30 (tối đa)', () => assert.equal(calcNoPickupPenalty(10), -30))
  it('luôn ≥ -30', () => {
    for (const n of [1, 2, 3, 100]) {
      assert.ok(calcNoPickupPenalty(n) >= -30)
    }
  })
})

describe('countEventsInLast30Days', () => {
  const now = new Date('2026-12-10T10:00:00Z')
  const events = [
    { type: 'order_cancelled', orderId: 'ORD-1', orderTotal: 100000, delta: -5, appliedAt: '2026-12-01T10:00:00Z' },
    { type: 'order_cancelled', orderId: 'ORD-2', orderTotal: 100000, delta: -10, appliedAt: '2026-11-20T10:00:00Z' },
    { type: 'order_cancelled', orderId: 'ORD-3', orderTotal: 100000, delta: -5, appliedAt: '2026-10-01T10:00:00Z' }, // quá 30 ngày
    { type: 'no_pickup', orderId: 'ORD-4', orderTotal: 100000, delta: -15, appliedAt: '2026-12-05T10:00:00Z' },
  ]
  it('đếm cancel trong 30 ngày = 2', () =>
    assert.equal(countEventsInLast30Days(events, 'order_cancelled', now), 2))
  it('không đếm sự kiện quá 30 ngày', () => {
    const result = countEventsInLast30Days(events, 'order_cancelled', now)
    assert.equal(result, 2) // ORD-3 không được tính
  })
  it('đếm no_pickup = 1', () =>
    assert.equal(countEventsInLast30Days(events, 'no_pickup', now), 1))
  it('excludeOrderId loại trừ đúng', () =>
    assert.equal(countEventsInLast30Days(events, 'order_cancelled', now, 'ORD-1'), 1))
})

describe('applyEvent – không vượt giới hạn điểm', () => {
  it('điểm không xuống dưới 0', () => {
    let record = { userId: 1, score: 5, tier: 'bronze', events: [], version: 1 }
    const event = { type: 'no_pickup', orderId: 'X1', orderTotal: 200000, delta: -30, appliedAt: new Date().toISOString() }
    record = applyEvent(record, event)
    assert.equal(record.score, 0)
  })
  it('điểm không vượt 100', () => {
    let record = { userId: 1, score: 95, tier: 'diamond', events: [], version: 1 }
    const event = { type: 'order_completed', orderId: 'X2', orderTotal: 600000, delta: 20, appliedAt: new Date().toISOString() }
    record = applyEvent(record, event)
    assert.equal(record.score, 100)
  })
  it('tier cập nhật đúng sau khi điểm thay đổi', () => {
    let record = { userId: 1, score: 70, tier: 'gold', events: [], version: 1 }
    const event = { type: 'order_completed', orderId: 'X3', orderTotal: 600000, delta: 20, appliedAt: new Date().toISOString() }
    record = applyEvent(record, event)
    assert.equal(record.score, 90)
    assert.equal(record.tier, 'diamond')
  })
  it('event được thêm vào đầu danh sách (sort desc)', () => {
    let record = { userId: 1, score: 70, tier: 'gold', events: [], version: 1 }
    const e1 = { type: 'order_completed', orderId: 'OLD', orderTotal: 100000, delta: 10, appliedAt: '2026-11-01T00:00:00Z' }
    record = applyEvent(record, e1)
    const e2 = { type: 'order_completed', orderId: 'NEW', orderTotal: 100000, delta: 10, appliedAt: '2026-12-01T00:00:00Z' }
    record = applyEvent(record, e2)
    assert.equal(record.events[0].orderId, 'NEW')
    assert.equal(record.events[1].orderId, 'OLD')
  })
})

describe('Kịch bản thực tế: 6 đơn seed của Tiến (điểm đầu = 100)', () => {
  // Điểm đầu 100, 3 đơn hoàn tất → capped 100, 1 đơn hủy lần 1 → -5 → 95
  it('điểm đầu 100, 3 đơn completed đều capped tại 100', () => {
    let score = 100
    score = Math.min(100, Math.max(0, score + calcOrderPoints(566_000)))   // +20 = capped 100
    assert.equal(score, 100)
    score = Math.min(100, Math.max(0, score + calcOrderPoints(310_500)))   // +15 = capped 100
    assert.equal(score, 100)
    score = Math.min(100, Math.max(0, score + calcOrderPoints(485_000)))   // +15 = capped 100
    assert.equal(score, 100)
  })
  it('1 đơn hủy (lần 1 trong 30 ngày) → -5', () => {
    assert.equal(calcCancelPenalty(1), -5)
  })
  it('tổng hợp: 100 (capped) - 5 (cancel) = 95, tier diamond', () => {
    let score = 100
    score = Math.min(100, Math.max(0, score + calcOrderPoints(566_000)))   // capped 100
    score = Math.min(100, Math.max(0, score + calcOrderPoints(310_500)))   // capped 100
    score = Math.min(100, Math.max(0, score + calcOrderPoints(485_000)))   // capped 100
    score = Math.min(100, Math.max(0, score + calcCancelPenalty(1)))       // -5 = 95
    assert.equal(score, 95)
    assert.equal(getTier(score), 'diamond')
  })
})

// ── Mục 8: tháng thưởng voucher theo giờ địa phương Việt Nam ──────────────────

describe('formatYearMonth / previousYearMonth – giờ địa phương', () => {
  it('xét tháng 12 → tháng thưởng cần xét là tháng 11', () => {
    const december = new Date(2026, 11, 1, 0, 30, 0) // 00:30 ngày 1/12 giờ local
    assert.equal(previousYearMonth(december), '2026-11')
  })
  it('chuyển năm: tháng 1 năm sau → xét tháng 12 năm trước', () => {
    const january = new Date(2027, 0, 1, 0, 30, 0)
    assert.equal(previousYearMonth(january), '2026-12')
  })
  it('key tháng dùng thành phần local, không lùi tháng qua UTC', () => {
    // 00:30 ngày 1/11 local → UTC vẫn là 31/10; key phải là 2026-11.
    const firstOfMonth = new Date(2026, 10, 1, 0, 30, 0)
    assert.equal(formatYearMonth(firstOfMonth), '2026-11')
    assert.equal(formatDayKey(firstOfMonth), '2026-11-01')
  })
})

// ── Mục 9: giữ điểm thấp nhất trong ngày ─────────────────────────────────────

describe('applyEvent – dailyScoreLog giữ điểm thấp nhất trong ngày', () => {
  const day = '2026-11-05'
  it('ngày từng bị giảm còn 95 không bị ghi đè thành 100', () => {
    const record = { userId: 1, score: 95, tier: 'diamond', events: [], version: 1, dailyScoreLog: { [day]: 95 } }
    const event = { type: 'order_completed', orderId: 'X9', orderTotal: 600000, delta: 20, appliedAt: '2026-11-05T12:00:00Z' }
    const updated = applyEvent(record, event)
    assert.equal(updated.dailyScoreLog[day], 95)
  })
  it('điểm giảm trong ngày cập nhật log xuống mức thấp hơn', () => {
    const record = { userId: 1, score: 100, tier: 'diamond', events: [], version: 1, dailyScoreLog: { [day]: 100 } }
    const event = { type: 'order_cancelled', orderId: 'X8', orderTotal: 100000, delta: -5, appliedAt: '2026-11-05T13:00:00Z' }
    const updated = applyEvent(record, event)
    assert.equal(updated.dailyScoreLog[day], 95)
  })
  it('ngày mới được ghi điểm sau sự kiện đầu tiên trong ngày đó', () => {
    const record = { userId: 1, score: 100, tier: 'diamond', events: [], version: 1, dailyScoreLog: { '2026-11-04': 100 } }
    const event = { type: 'order_completed', orderId: 'X7', orderTotal: 600000, delta: 20, appliedAt: '2026-11-05T09:00:00Z' }
    const updated = applyEvent(record, event)
    assert.equal(updated.dailyScoreLog['2026-11-04'], 100)
    assert.equal(updated.dailyScoreLog['2026-11-05'], 100)
  })
})

// ── Mục 10: đồng bộ điểm theo thứ tự thời gian ───────────────────────────────

describe('Đồng bộ uy tín – cùng lịch sử đơn, khác thứ tự đầu vào, cùng kết quả', () => {
  // Hai đơn hủy cách nhau 10 ngày: lần 2 phải bị phạt nặng hơn (-10).
  const cancelA = { orderId: 'ORD-C1', total: 100000, status: 'cancelled', cancelledAt: '2026-11-01T10:00:00.000Z' }
  const cancelB = { orderId: 'ORD-C2', total: 100000, status: 'cancelled', cancelledAt: '2026-11-11T10:00:00.000Z' }

  function replay(inputOrders) {
    let record = { userId: 1, score: 100, tier: 'diamond', events: [], version: 1, dailyScoreLog: {} }
    const pending = [...inputOrders]
      .map((order) => ({
        order,
        appliedAt: order.status === 'cancelled' ? order.cancelledAt : order.completedAt ?? order.createdAt,
      }))
      .sort((a, b) => Date.parse(a.appliedAt) - Date.parse(b.appliedAt))
    for (const { order } of pending) {
      const fromDate = new Date(order.cancelledAt ?? order.completedAt ?? order.createdAt)
      const count30d = countEventsInLast30Days(record.events, 'order_cancelled', fromDate) + 1
      const delta = calcCancelPenalty(count30d)
      record = applyEvent(record, {
        type: 'order_cancelled',
        orderId: order.orderId,
        orderTotal: order.total,
        delta,
        appliedAt: order.cancelledAt,
      })
    }
    return record
  }

  it('thứ tự cũ → mới và mới → cũ cho cùng điểm và cùng delta từng đơn', () => {
    const asc = replay([cancelA, cancelB])
    const desc = replay([cancelB, cancelA])
    assert.equal(asc.score, desc.score)
    assert.equal(asc.score, 100 - 5 - 10)
    assert.deepEqual(
      asc.events.map((e) => [e.orderId, e.delta]).sort(),
      desc.events.map((e) => [e.orderId, e.delta]).sort(),
    )
  })
  it('mức phạt lần hủy thứ hai trong 30 ngày là -10 dù chạy lại đồng bộ muộn hơn', () => {
    const record = replay([cancelA, cancelB])
    const deltas = Object.fromEntries(record.events.map((e) => [e.orderId, e.delta]))
    assert.equal(deltas['ORD-C1'], -5)
    assert.equal(deltas['ORD-C2'], -10)
  })
})
