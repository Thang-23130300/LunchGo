import { useMemo, useState } from 'react'
import { useSyncExternalStore } from 'react'
import { Link } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import { selectCurrentUserId } from '@/features/auth/authSlice'
import {
  getAllVoucherGrants,
  subscribeReputation,
  type VoucherGrant,
} from '@/features/reputation/reputationStorage'
import { useOrders } from '@/features/orders/useOrders'
import { findVoucher } from '@/data/vouchers'
import '@/styles/vouchers.scss'

// ─── Types ────────────────────────────────────────────────────────────────────

type VoucherFilter = 'all' | 'available' | 'used'

/**
 * Thẻ voucher hiển thị trên UI.
 * - source 'grant'  → voucher thưởng uy tín (LUCKY50), đọc từ reputationStorage
 * - source 'order'  → mã nhập tay đã dùng trong đơn hàng, trích từ orderStorage/API
 */
type VoucherEntry =
  | (VoucherGrant & { source: 'grant' })
  | {
      source: 'order'
      code: string
      uses: 0
      orderIds: string[]  // tất cả đơn đã dùng mã này
      usedAt: string      // ISO của lần dùng gần nhất
      discount: number    // tổng giảm giá các lần
    }

const FILTER_OPTIONS: { value: VoucherFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'available', label: 'Chưa dùng' },
  { value: 'used', label: 'Đã dùng' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}

const priceFormatter = new Intl.NumberFormat('vi-VN')
function formatPrice(value: number): string {
  return priceFormatter.format(value) + 'đ'
}

function formatDiscount(type: string, value: number, maxDiscount?: number | null): string {
  if (type === 'PERCENT') {
    const max = maxDiscount ? ` (tối đa ${formatPrice(maxDiscount)})` : ''
    return `Giảm ${value}%${max}`
  }
  return `Giảm ${formatPrice(value)}`
}

// ─── VoucherCard ──────────────────────────────────────────────────────────────

function VoucherCard({ entry }: { entry: VoucherEntry }) {
  const voucher = findVoucher(entry.code)

  if (entry.source === 'grant') {
    const isAvailable = entry.uses > 0
    const usedCount = entry.consumedOrderIds?.length ?? 0
    return (
      <article className={`voucher-card${isAvailable ? '' : ' voucher-card--used'}`}>
        <div className="voucher-card__left">
          <span className="voucher-card__icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="7" width="20" height="10" rx="2" />
              <path d="M9 7v10M6 11h.01M6 13h.01" />
            </svg>
          </span>
          <div>
            <strong className="voucher-card__code">{entry.code}</strong>
            {voucher
              ? <p className="voucher-card__desc">
                  {formatDiscount(voucher.type, voucher.value, voucher.maxDiscount)}
                  {voucher.minOrderValue > 0 && ` · Đơn từ ${formatPrice(voucher.minOrderValue)}`}
                </p>
              : <p className="voucher-card__desc">Mã giảm giá đặc biệt</p>
            }
          </div>
        </div>
        <div className="voucher-card__right">
          <span className={`voucher-card__badge${isAvailable ? ' voucher-card__badge--available' : ' voucher-card__badge--used'}`}>
            {isAvailable ? `Còn ${entry.uses} lượt` : 'Đã dùng'}
          </span>
          {usedCount > 0 && <p className="voucher-card__used-count">Đã dùng {usedCount} lần</p>}
          <p className="voucher-card__granted">Nhận ngày {formatDate(entry.grantedAt)}</p>
          {entry.consumedOrderIds && entry.consumedOrderIds.length > 0 && (
            <div className="voucher-card__orders">
              {entry.consumedOrderIds.map(id => (
                <Link
                  key={id}
                  to={`/account/orders/${id}`}
                  className="voucher-card__order-link"
                  title={`Xem chi tiết đơn ${id}`}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="5" y="3" width="14" height="18" rx="2" />
                    <path d="M9 8h6M9 12h6M9 16h4" />
                  </svg>
                  Xem đơn hàng
                </Link>
              ))}
            </div>
          )}
        </div>
      </article>
    )
  }

  // source === 'order': mã nhập tay, luôn ở trạng thái đã dùng
  return (
    <article className="voucher-card voucher-card--used">
      <div className="voucher-card__left">
        <span className="voucher-card__icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="2" y="7" width="20" height="10" rx="2" />
            <path d="M9 7v10M6 11h.01M6 13h.01" />
          </svg>
        </span>
        <div>
          <strong className="voucher-card__code">{entry.code}</strong>
          {voucher
            ? <p className="voucher-card__desc">
                {formatDiscount(voucher.type, voucher.value, voucher.maxDiscount)}
                {voucher.minOrderValue > 0 && ` · Đơn từ ${formatPrice(voucher.minOrderValue)}`}
              </p>
            : <p className="voucher-card__desc">Mã giảm giá đặc biệt</p>
          }
        </div>
      </div>
      <div className="voucher-card__right">
        <span className="voucher-card__badge voucher-card__badge--used">Đã dùng</span>
        {entry.discount > 0 && (
          <p className="voucher-card__used-count">Giảm {formatPrice(entry.discount)}</p>
        )}
        <p className="voucher-card__granted">Dùng ngày {formatDate(entry.usedAt)}</p>
        <div className="voucher-card__orders">
          {entry.orderIds.map(id => (
            <Link
              key={id}
              to={`/account/orders/${id}`}
              className="voucher-card__order-link"
              title={`Xem chi tiết đơn ${id}`}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <path d="M9 8h6M9 12h6M9 16h4" />
              </svg>
              Xem đơn hàng
            </Link>
          ))}
        </div>
      </div>
    </article>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

function VouchersPage() {
  usePageTitle('Voucher của tôi')

  const userId = useAppSelector(selectCurrentUserId)
  const [filter, setFilter] = useState<VoucherFilter>('all')

  // ── Nguồn 1: voucher thưởng uy tín từ reputationStorage ──────────────────
  const reputationSnapshot = useSyncExternalStore(
    subscribeReputation,
    () => userId === null ? '[]' : JSON.stringify(getAllVoucherGrants(userId)),
    () => '',
  )

  const grantEntries = useMemo<VoucherEntry[]>(
    () => (JSON.parse(reputationSnapshot || '[]') as VoucherGrant[]).map(g => ({ ...g, source: 'grant' as const })),
    [reputationSnapshot],
  )

  // ── Nguồn 2: mã nhập tay trích từ đơn hàng ───────────────────────────────
  const { orders } = useOrders(userId)

  const orderEntries = useMemo<VoucherEntry[]>(() => {
    // Mã nhập tay: bất kỳ voucherCode nào không phải LUCKY50
    // (LUCKY50 đã được theo dõi qua reputationStorage, tránh hiển thị trùng)
    const REPUTATION_CODES = new Set(['LUCKY50'])

    // Nhóm theo code để gộp các đơn dùng cùng mã
    const byCode = new Map<string, { orderId: string; usedAt: string; discount: number }[]>()

    for (const order of orders) {
      if (!order.voucherCode || REPUTATION_CODES.has(order.voucherCode) || order.discount <= 0) continue
      const existing = byCode.get(order.voucherCode) ?? []
      existing.push({
        orderId: order.orderId,
        usedAt: order.createdAt,
        discount: order.discount,
      })
      byCode.set(order.voucherCode, existing)
    }

    // Mỗi code cho ra một entry đại diện (dùng lần dùng gần nhất làm mốc)
    return [...byCode.entries()].map(([code, usages]) => {
      const latest = usages.reduce((a, b) => a.usedAt > b.usedAt ? a : b)
      return {
        source: 'order' as const,
        code,
        uses: 0,
        orderIds: usages.map(u => u.orderId),
        usedAt: latest.usedAt,
        // Tổng giảm giá các lần dùng mã này
        discount: usages.reduce((sum, u) => sum + u.discount, 0),
      }
    })
  }, [orders])

  // ── Gộp hai nguồn ─────────────────────────────────────────────────────────
  const allEntries = useMemo<VoucherEntry[]>(() => {
    // Loại bỏ trùng lặp: nếu một mã đã có trong grants thì không thêm từ orders
    const grantCodes = new Set(grantEntries.map(g => g.code))
    const filteredOrderEntries = orderEntries.filter(e => !grantCodes.has(e.code))
    return [...grantEntries, ...filteredOrderEntries]
  }, [grantEntries, orderEntries])

  // ── Lọc theo tab ──────────────────────────────────────────────────────────
  const filteredEntries = useMemo(() => {
    if (filter === 'available') return allEntries.filter(e => e.uses > 0)
    if (filter === 'used') return allEntries.filter(e =>
      e.uses === 0 ||
      (e.source === 'grant' && (e.consumedOrderIds?.length ?? 0) > 0),
    )
    return allEntries
  }, [allEntries, filter])

  const availableCount = allEntries.filter(e => e.uses > 0).length
  const usedCount = allEntries.filter(e => e.uses === 0 || (e.source === 'grant' && (e.consumedOrderIds?.length ?? 0) > 0)).length

  return (
    <div className="vouchers-page">

      {/* Banner hướng dẫn nhận voucher */}
      <div className="vouchers-info" role="note">
        <span className="vouchers-info__icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v6m0 3v1" />
          </svg>
        </span>
        <p>
          Duy trì <strong>100 điểm uy tín mỗi ngày trong tháng</strong> để tự động nhận{' '}
          <strong>3 lượt LUCKY50</strong> (giảm 50%, tối đa 50.000đ) vào đầu tháng sau.
        </p>
      </div>

      {/* Bộ lọc 3 tab */}
      <div className="vouchers-filter" role="group" aria-label="Lọc voucher">
        {FILTER_OPTIONS.map(opt => (
          <button
            key={opt.value}
            type="button"
            className={`vouchers-filter__btn${filter === opt.value ? ' vouchers-filter__btn--active' : ''}`}
            aria-pressed={filter === opt.value}
            onClick={() => setFilter(opt.value)}
          >
            {opt.label}
            {opt.value === 'available' && availableCount > 0 && (
              <span className="vouchers-filter__count">{availableCount}</span>
            )}
            {opt.value === 'used' && usedCount > 0 && (
              <span className="vouchers-filter__count vouchers-filter__count--used">{usedCount}</span>
            )}
          </button>
        ))}
      </div>

      {/* Danh sách voucher */}
      {filteredEntries.length === 0 ? (
        <div className="vouchers-empty">
          <span aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
              <rect x="2" y="7" width="20" height="10" rx="2" />
              <path d="M9 7v10M6 11h.01M6 13h.01" />
            </svg>
          </span>
          <h3>
            {filter === 'available' ? 'Chưa có voucher nào' :
             filter === 'used' ? 'Chưa dùng voucher nào' :
             'Chưa có voucher nào'}
          </h3>
          <p>
            {filter === 'all' || filter === 'available'
              ? 'Duy trì điểm uy tín 100 mỗi ngày trong một tháng để nhận LUCKY50 vào đầu tháng sau.'
              : 'Các voucher đã sử dụng sẽ hiển thị ở đây.'}
          </p>
        </div>
      ) : (
        <ul className="vouchers-list" aria-label="Danh sách voucher">
          {filteredEntries.map((entry, index) => (
            <li key={`${entry.code}-${entry.source}-${index}`}>
              <VoucherCard entry={entry} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default VouchersPage
