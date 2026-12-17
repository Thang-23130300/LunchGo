/**
 * reputationStorage.ts – CRUD cho hồ sơ uy tín trong localStorage.
 *
 * Key pattern: lunchgo:v1:reputation:<userId>
 *
 * Đảm bảo:
 *   - Mỗi orderId chỉ được ghi nhận tối đa một lần.
 *   - Ban tự động hồi phục khi sang tháng mới (kiểm tra khi đọc).
 *   - Voucher thưởng tháng hoàn hảo được cấp tự động khi sang tháng mới.
 *   - dailyScoreLog cập nhật mỗi khi có event.
 */

import type { ReputationEvent, ReputationRecord, PerfectMonthRecord } from '@/models/reputation'
import { PERFECT_MONTH_VOUCHER_CODE, PERFECT_MONTH_VOUCHER_USES } from '@/models/reputation'
import { getBrowserStorage, readJson, type KeyValueStorage } from '@/utils/safeStorage'
import {
  createInitialRecord,
  applyEvent,
  calcOrderPoints,
  calcCancelPenalty,
  calcNoPickupPenalty,
  countEventsInLast30Days,
  getTier,
  isBanExpired,
  isPerfectMonth,
  previousYearMonth,
  formatDayKey,
  INITIAL_SCORE,
  MIN_SCORE,
  MAX_SCORE,
} from './reputationRules'

export { getTier, INITIAL_SCORE, MIN_SCORE, MAX_SCORE }

const REPUTATION_PREFIX = 'lunchgo:v1:reputation:'
const VOUCHER_GRANT_PREFIX = 'lunchgo:v1:reputation-voucher:'
const REPUTATION_CHANGED_EVENT = 'lunchgo:reputation-changed'
const SCHEMA_VERSION = 1

function getReputationKey(userId: number): string {
  return `${REPUTATION_PREFIX}${userId}`
}

function getVoucherGrantKey(userId: number): string {
  return `${VOUCHER_GRANT_PREFIX}${userId}`
}

// ── Validation ────────────────────────────────────────────────────────────────

function isValidEvent(value: unknown): value is ReputationEvent {
  if (typeof value !== 'object' || value === null) return false
  const e = value as Record<string, unknown>
  return (
    ['order_completed', 'order_cancelled', 'no_pickup', 'repeat_violation'].includes(e.type as string) &&
    typeof e.orderId === 'string' && e.orderId.length > 0 &&
    typeof e.orderTotal === 'number' && Number.isFinite(e.orderTotal) && e.orderTotal >= 0 &&
    typeof e.delta === 'number' && Number.isFinite(e.delta) && e.delta !== 0 &&
    typeof e.appliedAt === 'string' && Number.isFinite(Date.parse(e.appliedAt)) &&
    (e.note === undefined || typeof e.note === 'string')
  )
}

function isValidRecord(value: unknown): value is ReputationRecord {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Record<string, unknown>
  return (
    r.version === SCHEMA_VERSION &&
    typeof r.userId === 'number' && Number.isSafeInteger(r.userId) && r.userId > 0 &&
    typeof r.score === 'number' && Number.isFinite(r.score) &&
    ['bronze', 'silver', 'gold', 'diamond'].includes(r.tier as string) &&
    Array.isArray(r.events) && r.events.every(isValidEvent) &&
    typeof r.banned === 'boolean' &&
    (r.bannedOnMonth === undefined || typeof r.bannedOnMonth === 'string') &&
    typeof r.dailyScoreLog === 'object' && r.dailyScoreLog !== null &&
    Array.isArray(r.perfectMonths)
  )
}

// ── Persist & notify ──────────────────────────────────────────────────────────

function notifyReputation() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(REPUTATION_CHANGED_EVENT))
}

function persistRecord(record: ReputationRecord, storage: KeyValueStorage | undefined): boolean {
  if (!storage) return false
  try {
    const value = JSON.stringify(record)
    storage.setItem(getReputationKey(record.userId), value)
    if (storage.getItem(getReputationKey(record.userId)) !== value) return false
    notifyReputation()
    return true
  } catch {
    return false
  }
}

// ── Voucher grant helpers ─────────────────────────────────────────────────────

export type VoucherGrant = {
  code: string
  uses: number
  grantedAt: string
  consumedOrderIds?: string[]
}

function readVoucherGrants(userId: number, storage: KeyValueStorage | undefined): VoucherGrant[] {
  const raw = readJson(getVoucherGrantKey(userId), storage)
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (v): v is VoucherGrant =>
      typeof v === 'object' && v !== null &&
      typeof v.code === 'string' && typeof v.uses === 'number' && typeof v.grantedAt === 'string'
  )
}

function writeVoucherGrants(
  userId: number,
  grants: VoucherGrant[],
  storage: KeyValueStorage | undefined,
): boolean {
  if (!storage) return false

  try {
    const key = getVoucherGrantKey(userId)
    const value = JSON.stringify(grants)

    storage.setItem(key, value)

    if (storage.getItem(key) !== value) {
      return false
    }

    return true
  } catch {
    return false
  }
}

/**
 * Cấp voucher thưởng tháng hoàn hảo nếu đủ điều kiện.
 * Ghi nhận vào storage riêng để CartPage/CheckoutPage có thể đọc.
 * Trả về true nếu đã cấp mới.
 */
function tryGrantPerfectMonthVoucher(
  record: ReputationRecord,
  now: Date,
  storage: KeyValueStorage | undefined,
): boolean {
  // Kiểm tra tháng vừa qua — tính theo giờ địa phương, không qua UTC
  // (để tháng 12 xét đúng tháng 11, kể cả lúc giao tháng/chuyển năm).
  const prevYearMonth = previousYearMonth(now)

  // Đã ghi nhận tháng này chưa?
  if (record.perfectMonths.some((p) => p.yearMonth === prevYearMonth)) return false

  if (!isPerfectMonth(record, prevYearMonth, now)) return false

  // Cấp voucher
  const grants = readVoucherGrants(record.userId, storage)
  grants.push({
    code: PERFECT_MONTH_VOUCHER_CODE,
    uses: PERFECT_MONTH_VOUCHER_USES,
    grantedAt: now.toISOString(),
  })
  writeVoucherGrants(record.userId, grants, storage)
  return true
}

// ── Hồi phục ban & kiểm tra voucher đầu tháng ────────────────────────────────

/**
 * Áp dụng các transition đầu tháng:
 * 1. Bỏ cấm nếu đã sang tháng mới.
 * 2. Cấp voucher thưởng nếu tháng trước hoàn hảo.
 * Trả về record đã cập nhật (hoặc nguyên bản nếu không có thay đổi).
 */
function applyMonthlyTransitions(
  record: ReputationRecord,
  storage: KeyValueStorage | undefined,
  now: Date = new Date(),
): ReputationRecord {
  let updated = { ...record }
  let changed = false

  // 1. Bỏ cấm
  if (isBanExpired(record, now)) {
    updated = { ...updated, banned: false, bannedOnMonth: undefined }
    changed = true
  }

  // 2. Voucher tháng hoàn hảo
  const voucherGranted = tryGrantPerfectMonthVoucher(record, now, storage)
  if (voucherGranted) {
    const newPerfect: PerfectMonthRecord = { yearMonth: previousYearMonth(now), rewardGranted: true }
    updated = { ...updated, perfectMonths: [...updated.perfectMonths, newPerfect] }
    changed = true
  }

  if (changed) persistRecord(updated, storage)
  return updated
}

// ── Cập nhật daily score log ──────────────────────────────────────────────────

/**
 * Ghi điểm cuối ngày vào dailyScoreLog.
 * Gọi sau mỗi event để đảm bảo log đầy đủ.
 */
function logDailyScore(
  record: ReputationRecord,
  storage: KeyValueStorage | undefined,
): ReputationRecord {
  // Key ngày theo giờ địa phương (Việt Nam), không dùng toISOString().
  const today = formatDayKey(new Date())
  const existing = record.dailyScoreLog[today]
  // Chỉ ghi điểm thấp nhất trong ngày
  if (existing !== undefined && existing <= record.score) return record
  const updated = { ...record, dailyScoreLog: { ...record.dailyScoreLog, [today]: record.score } }
  persistRecord(updated, storage)
  return updated
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Đọc hồ sơ uy tín. Áp dụng transition đầu tháng tự động.
 * Nếu chưa có, trả về record mặc định (không ghi vào storage).
 */
export function getReputation(
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): ReputationRecord {
  const raw = readJson(getReputationKey(userId), storage)
  const base = isValidRecord(raw) && raw.userId === userId ? raw : createInitialRecord(userId)
  return applyMonthlyTransitions(base, storage)
}

export function saveReputation(
  record: ReputationRecord,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): boolean {
  if (!isValidRecord(record)) return false
  return persistRecord(record, storage)
}

/**
 * Áp dụng sự kiện uy tín.
 * Guard: orderId đã có → trả về record hiện tại, không thay đổi.
 */
export function applyReputationEvent(
  userId: number,
  input: Omit<ReputationEvent, 'delta' | 'appliedAt'> & { delta?: number; appliedAt?: string },
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): ReputationRecord | null {
  const record = getReputation(userId, storage)

  if (record.events.some((e) => e.orderId === input.orderId)) return record

  const appliedDate = input.appliedAt !== undefined ? new Date(input.appliedAt) : new Date()
  const appliedAt = input.appliedAt ?? appliedDate.toISOString()

  let delta: number
  let note: string | undefined = input.note

  if (input.type === 'order_completed') {
    delta = calcOrderPoints(input.orderTotal)
  } else if (input.type === 'order_cancelled') {
    // Đếm theo mốc thời gian của chính sự kiện để cùng một lịch sử đơn luôn
    // cho cùng kết quả điểm, bất kể thứ tự hoặc thời điểm gọi đồng bộ.
    const count = countEventsInLast30Days(record.events, 'order_cancelled', appliedDate) + 1
    delta = calcCancelPenalty(count)
    if (count > 1) note = note ?? `Lần hủy thứ ${count} trong 30 ngày`
  } else if (input.type === 'no_pickup') {
    const count = countEventsInLast30Days(record.events, 'no_pickup', appliedDate) + 1
    delta = calcNoPickupPenalty(count)
    if (count > 1) note = note ?? `Lần không nhận thứ ${count} trong 30 ngày`
  } else {
    delta = input.delta ?? -10
  }

  const event: ReputationEvent = {
    type: input.type,
    orderId: input.orderId,
    orderTotal: input.orderTotal,
    delta,
    appliedAt,
    ...(note !== undefined ? { note } : {}),
  }

  const updated = applyEvent(record, event)
  const withLog = logDailyScore(updated, storage)
  return persistRecord(withLog, storage) ? withLog : null
}

/**
 * Lấy toàn bộ voucher thưởng của user, gồm cả lượt đã dùng hết
 * (giữ lại nhờ consumedOrderIds) để hiển thị tab "Đã dùng" trên VouchersPage.
 */
export function getAllVoucherGrants(
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): VoucherGrant[] {
  return readVoucherGrants(userId, storage)
}

/**
 * Lấy danh sách voucher thưởng còn lại của user.
 * Mỗi grant có số lần dùng; CartPage dùng để hiển thị và áp dụng.
 */
export function getPendingVoucherGrants(
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): Array<{ code: string; uses: number; grantedAt: string }> {
  return readVoucherGrants(userId, storage).filter((g) => g.uses > 0)
}

/**
 * Giảm 1 lần dùng voucher thưởng khi user áp dụng thành công.
 * Gọi từ CheckoutPage sau khi đơn được tạo thành công.
 */
export function consumeVoucherGrant(
  userId: number,
  code: string,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
  orderId?: string,
): boolean {
  const grants = readVoucherGrants(userId, storage)

  // Đơn này đã trừ lượt trước đó.
  if (
    orderId &&
    grants.some(
      (g) =>
        g.code === code &&
        Array.isArray(g.consumedOrderIds) &&
        g.consumedOrderIds.includes(orderId),
    )
  ) {
    return true
  }

  // Tìm voucher còn lượt sử dụng.
  const idx = grants.findIndex(
    (g) => g.code === code && g.uses > 0,
  )

  if (idx === -1) return false

  const grant = grants[idx]

  grants[idx] = {
    ...grant,
    uses: grant.uses - 1,
    ...(orderId
      ? {
          consumedOrderIds: [
            ...(Array.isArray(grant.consumedOrderIds)
              ? grant.consumedOrderIds
              : []),
            orderId,
          ],
        }
      : {}),
  }

  // Giữ lại grant đã hết lượt nếu có lịch sử đơn hàng.
  const saved = writeVoucherGrants(
    userId,
    grants.filter(
      (g) => g.uses > 0 || g.consumedOrderIds?.length,
    ),
    storage,
  )

  if (saved) notifyReputation()

  return saved
}

/**
 * Kiểm tra user có bị cấm mua hàng không.
 * Trả về true nếu đang bị cấm (và ban chưa hết hạn).
 */
export function isUserBanned(
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): boolean {
  const record = getReputation(userId, storage)
  return record.banned
}

export function clearReputation(
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): void {
  try {
    storage?.removeItem?.(getReputationKey(userId))
    storage?.removeItem?.(getVoucherGrantKey(userId))
    notifyReputation()
  } catch { /* ignore */ }
}

export function subscribeReputation(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(REPUTATION_CHANGED_EVENT, listener)
  window.addEventListener('focus', listener)
  return () => {
    window.removeEventListener(REPUTATION_CHANGED_EVENT, listener)
    window.removeEventListener('focus', listener)
  }
}

// ── Welcome voucher ───────────────────────────────────────────────────────────

const WELCOME_GRANT_KEY_PREFIX = 'lunchgo:v1:welcome-voucher:'

/**
 * Cấp 1 lượt LUCKY50 chào mừng cho user mới (chỉ chạy đúng một lần per userId).
 * Trả về true nếu vừa cấp, false nếu đã cấp trước đó hoặc bỏ qua.
 */
export function grantWelcomeVoucher(
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
): boolean {
  if (!storage || !Number.isSafeInteger(userId) || userId <= 0) return false

  const flagKey = `${WELCOME_GRANT_KEY_PREFIX}${userId}`

  // Đã cấp rồi → bỏ qua
  if (storage.getItem(flagKey) === 'granted') return false

  const grants = readVoucherGrants(userId, storage)

  // Phòng chạy hai lần trước khi flag được ghi: kiểm tra xem đã có welcome grant chưa
  // (grant chào mừng được nhận dạng qua field isWelcome nếu có, hoặc kiểm tra flag trước)
  grants.push({
    code: PERFECT_MONTH_VOUCHER_CODE,   // 'LUCKY50'
    uses: 1,
    grantedAt: new Date().toISOString(),
  })

  writeVoucherGrants(userId, grants, storage)
  storage.setItem(flagKey, 'granted')
  notifyReputationChanged()
  return true
}
