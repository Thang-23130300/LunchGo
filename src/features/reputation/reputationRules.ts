/**
 * reputationRules.ts – Hàm tính điểm uy tín thuần túy (pure functions).
 *
 * Quy tắc điểm:
 *   Điểm khởi đầu: 100, giới hạn [0, 100], mọi delta là bội số 5.
 *
 * Cộng (order_completed):
 *   < 100k → +5 | 100k–300k → +10 | 300k–500k → +15 | ≥500k → +20
 *
 * Trừ (order_cancelled) — đếm trong 30 ngày:
 *   lần 1 → -5 | lần 2 → -10 | lần 3+ → -15
 *
 * Trừ (no_pickup) — đếm trong 30 ngày:
 *   lần 1 → -15 | lần 2 → -20 | lần 3+ → -30
 *
 * Giới hạn số loại món/đơn theo tier:
 *   bronze=2 | silver=4 | gold=6 | diamond=không giới hạn
 *
 * Cấm mua:
 *   Hạng Đồng + 1 lần no_pickup → banned đến đầu tháng tiếp theo.
 *
 * Voucher thưởng tháng:
 *   100 điểm mỗi ngày trong tháng → LUCKY50 × 3 đầu tháng sau.
 */

import type { ReputationEvent, ReputationRecord, ReputationTier } from '@/models/reputation'
import { TIER_MAX_ITEM_TYPES } from '@/models/reputation'

export { TIER_MAX_ITEM_TYPES }

// ── Helper thời gian theo giờ địa phương (Việt Nam, UTC+7) ────────────────────
// Không dùng toISOString(): chuyển ngày đầu tháng local sang UTC có thể lùi
// tháng (00:00 ngày 1/11 → 17:00 ngày 31/10 UTC), làm xét sai tháng thưởng.

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** "YYYY-MM" theo giờ địa phương. */
export function formatYearMonth(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`
}

/** Tháng liền trước theo giờ địa phương; xử lý lùi năm (01 → 12 của năm trước). */
export function previousYearMonth(date: Date): string {
  return formatYearMonth(new Date(date.getFullYear(), date.getMonth() - 1, 1))
}

/** "YYYY-MM-DD" theo giờ địa phương, dùng làm key dailyScoreLog. */
export function formatDayKey(date: Date): string {
  return `${formatYearMonth(date)}-${pad2(date.getDate())}`
}

/** Điểm khởi đầu khi tạo hồ sơ mới. */
export const INITIAL_SCORE = 100
export const MIN_SCORE = 0
export const MAX_SCORE = 100

const TIERS: Array<{ tier: ReputationTier; min: number }> = [
  { tier: 'diamond', min: 80 },
  { tier: 'gold',    min: 60 },
  { tier: 'silver',  min: 40 },
  { tier: 'bronze',  min: 0  },
]

export function getTier(score: number): ReputationTier {
  for (const { tier, min } of TIERS) {
    if (score >= min) return tier
  }
  return 'bronze'
}

function roundToMultipleOf5(value: number): number {
  return Math.round(value / 5) * 5
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value))
}

export function calcOrderPoints(orderTotal: number): number {
  let raw: number
  if (orderTotal < 100_000) raw = 5
  else if (orderTotal < 300_000) raw = 10
  else if (orderTotal < 500_000) raw = 15
  else raw = 20
  return clamp(roundToMultipleOf5(raw), 5, 30)
}

export function calcCancelPenalty(cancelCount30d: number): number {
  let raw: number
  if (cancelCount30d <= 1) raw = -5
  else if (cancelCount30d === 2) raw = -10
  else raw = -15
  return clamp(roundToMultipleOf5(raw), -30, -5)
}

export function calcNoPickupPenalty(noPickupCount30d: number): number {
  let raw: number
  if (noPickupCount30d <= 1) raw = -15
  else if (noPickupCount30d === 2) raw = -20
  else raw = -30
  return clamp(roundToMultipleOf5(raw), -30, -5)
}

export function countEventsInLast30Days(
  events: ReputationEvent[],
  type: ReputationEvent['type'],
  fromDate: Date,
  excludeOrderId?: string,
): number {
  const cutoff = new Date(fromDate)
  cutoff.setDate(cutoff.getDate() - 30)
  return events.filter((e) => {
    if (e.type !== type) return false
    if (excludeOrderId && e.orderId === excludeOrderId) return false
    const d = new Date(e.appliedAt)
    return d >= cutoff && d <= fromDate
  }).length
}

export function createInitialRecord(userId: number): ReputationRecord {
  return {
    userId,
    score: INITIAL_SCORE,
    tier: getTier(INITIAL_SCORE),
    events: [],
    banned: false,
    dailyScoreLog: {},
    perfectMonths: [],
    version: 1,
  }
}

export function applyEvent(
  record: ReputationRecord,
  event: ReputationEvent,
): ReputationRecord {
  const newScore = clamp(record.score + event.delta, MIN_SCORE, MAX_SCORE)
  const newTier = getTier(newScore)

  // Ghi nhận điểm thấp nhất trong ngày cho log tháng hoàn hảo.
  // Ngày tính theo giờ địa phương của thời điểm sự kiện.
  const dayKey = formatDayKey(new Date(event.appliedAt))
  const loggedScore = record.dailyScoreLog[dayKey]
  const dailyScoreLog = {
    ...record.dailyScoreLog,
    // Giữ điểm thấp nhất đã ghi; điểm cao hơn không ghi đè.
    [dayKey]: loggedScore === undefined || newScore < loggedScore ? newScore : loggedScore,
  }

  // Kiểm tra cấm mua: hạng Đồng + no_pickup
  let banned = record.banned
  let bannedOnMonth = record.bannedOnMonth
  if (event.type === 'no_pickup' && newTier === 'bronze') {
    banned = true
    bannedOnMonth = formatYearMonth(new Date(event.appliedAt))
  }

  return {
    ...record,
    score: newScore,
    tier: newTier,
    events: [event, ...record.events],
    banned,
    bannedOnMonth,
    dailyScoreLog,
  }
}

/** Kiểm tra xem ban có hết hạn chưa (sang tháng mới). */
export function isBanExpired(record: ReputationRecord, now: Date = new Date()): boolean {
  if (!record.banned || !record.bannedOnMonth) return false
  // So sánh tháng theo giờ địa phương, cùng định dạng "YYYY-MM".
  return formatYearMonth(now) > record.bannedOnMonth
}

/**
 * Kiểm tra tháng `yearMonth` ("YYYY-MM") có đủ điều kiện 100 điểm mỗi ngày không.
 * Điều kiện: mỗi ngày trong tháng đó đều có điểm = 100 trong dailyScoreLog.
 * Nếu tháng là tháng hiện tại (chưa kết thúc) → luôn trả false (chưa xét).
 */
export function isPerfectMonth(
  record: ReputationRecord,
  yearMonth: string,
  now: Date = new Date(),
): boolean {
  const currentMonth = formatYearMonth(now)
  if (yearMonth >= currentMonth) return false // chưa hết tháng

  const [year, month] = yearMonth.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()

  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = `${yearMonth}-${String(d).padStart(2, '0')}`
    if ((record.dailyScoreLog[dateKey] ?? -1) < 100) return false
  }
  return true
}

/**
 * Trả về số loại món tối đa trong 1 đơn theo tier.
 * null = không giới hạn.
 */
export function getMaxItemTypes(tier: ReputationTier): number | null {
  return TIER_MAX_ITEM_TYPES[tier]
}

/**
 * Kiểm tra giỏ hàng có vượt giới hạn loại món theo tier không.
 * @param productIds - Mảng productId trong giỏ (mỗi item 1 phần tử, kể cả trùng)
 * @param tier - Hạng hiện tại của user
 * @returns true nếu hợp lệ (không vượt giới hạn)
 */
export function isCartItemTypesValid(productIds: string[], tier: ReputationTier): boolean {
  const max = getMaxItemTypes(tier)
  if (max === null) return true
  const uniqueTypes = new Set(productIds).size
  return uniqueTypes <= max
}
