/**
 * reputation.ts – Định nghĩa kiểu dữ liệu cho module điểm uy tín.
 *
 * Mức xếp loại (tier) dựa theo điểm:
 *   - Đồng (bronze):   0–39   → tối đa 2 loại món/đơn; bị cấm mua nếu có no_pickup
 *   - Bạc (silver):    40–59  → tối đa 4 loại món/đơn
 *   - Vàng (gold):     60–79  → tối đa 6 loại món/đơn
 *   - Kim cương (diamond): 80–100 → không giới hạn
 *
 * Voucher thưởng: duy trì 100 điểm mỗi ngày trong tháng → nhận LUCKY50 × 3 đầu tháng sau.
 * Cấm mua: hạng Đồng + 1 lần no_pickup → banned cho đến đầu tháng tiếp theo.
 */

/** Bốn mức xếp loại uy tín. */
export type ReputationTier = 'bronze' | 'silver' | 'gold' | 'diamond'

/** Các loại sự kiện ảnh hưởng đến điểm uy tín. */
export type ReputationEventType =
  | 'order_completed'   // Đơn hoàn tất → cộng điểm
  | 'order_cancelled'   // Hủy đơn → trừ điểm
  | 'no_pickup'         // Không đến nhận món → trừ điểm (phạt nặng hơn cancel)
  | 'repeat_violation'  // Tái phạm trong 30 ngày → nhân hệ số phạt

/** Một lần cộng hoặc trừ điểm gắn với một đơn hàng cụ thể. */
export interface ReputationEvent {
  type: ReputationEventType
  /** Mã đơn hàng liên quan — dùng để guard "mỗi đơn chỉ được tính 1 lần". */
  orderId: string
  /** Giá trị đơn hàng tại thời điểm ghi nhận. */
  orderTotal: number
  /** Điểm thay đổi thực tế (dương = cộng, âm = trừ, bội số 5). */
  delta: number
  /** ISO string – thời điểm ghi nhận sự kiện. */
  appliedAt: string
  note?: string
}

/** Thông tin tháng tốt (100 điểm mỗi ngày) để trao voucher. */
export interface PerfectMonthRecord {
  /** Năm-tháng dạng "YYYY-MM". */
  yearMonth: string
  /** true nếu đã phát voucher thưởng cho tháng này rồi. */
  rewardGranted: boolean
}

/** Toàn bộ hồ sơ uy tín của một tài khoản. */
export interface ReputationRecord {
  userId: number
  score: number
  tier: ReputationTier
  events: ReputationEvent[]
  /**
   * Nếu true, tài khoản bị cấm mua hàng (hạng Đồng + no_pickup).
   * Tự động hồi phục vào đầu tháng tiếp theo.
   */
  banned: boolean
  /**
   * Tháng bị cấm, dạng "YYYY-MM". Dùng để so sánh với tháng hiện tại
   * để tự động bỏ cấm.
   */
  bannedOnMonth?: string
  /**
   * Điểm thấp nhất ghi nhận mỗi ngày trong tháng hiện tại.
   * Key: "YYYY-MM-DD", value: điểm cuối ngày.
   * Dùng để tính điều kiện voucher thưởng tháng.
   */
  dailyScoreLog: Record<string, number>
  /** Danh sách tháng tốt đã ghi nhận (tránh phát voucher 2 lần). */
  perfectMonths: PerfectMonthRecord[]
  version: number
}

/** Quy tắc giới hạn số loại món theo tier. */
export const TIER_MAX_ITEM_TYPES: Record<ReputationTier, number | null> = {
  bronze: 2,
  silver: 4,
  gold: 6,
  diamond: null, // không giới hạn
}

/** Mã voucher thưởng tháng hoàn hảo. */
export const PERFECT_MONTH_VOUCHER_CODE = 'LUCKY50'
/** Số lần sử dụng voucher thưởng. */
export const PERFECT_MONTH_VOUCHER_USES = 3
