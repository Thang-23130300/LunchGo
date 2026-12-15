import { useEffect, useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import { useMenuHref } from '@/app/useMenuHref'
import { selectCurrentUserId, selectIsAuthenticated } from '@/features/auth/authSlice'
import { selectCatalog } from '@/features/catalog/catalogSlice'
import { useOrders } from '@/features/orders/useOrders'
import { getOrderFulfillmentType } from '@/features/orders/orderValidation'
import { formatPickupCode } from '@/features/orders/pickupCode'
import { usePickupSlots, formatSlotRange } from '@/features/pickup/usePickupSlots'
import type { Order, OrderStatus, PickupSlot } from '@/models'
import Breadcrumb from '@/components/Breadcrumb'
import DishImage from '@/components/DishImage'
import '@/styles/orders.scss'

// ─── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 3

type StatusFilter = 'all' | OrderStatus
type FulfillmentFilter = 'all' | 'pickup' | 'delivery'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'placed', label: 'Đã đặt' },
  { value: 'completed', label: 'Hoàn thành' },
  { value: 'cancelled', label: 'Đã hủy' },
]

const FULFILLMENT_OPTIONS: { value: FulfillmentFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pickup', label: 'Nhận tại quầy' },
  { value: 'delivery', label: 'Giao tận nơi' },
]

const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Đã đặt',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const priceFormatter = new Intl.NumberFormat('vi-VN')
function formatPrice(price: number) {
  return priceFormatter.format(price) + '\u00a0₫'
}

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatEta(isoString: string): string {
  return new Date(isoString).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`order-card__status order-card__status--${status}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}

function OrderCard({
  order,
  baseUrl,
  menuHref,
  slots,
  productImageMap,
}: {
  order: Order
  baseUrl: string
  menuHref: string
  slots: PickupSlot[]
  productImageMap: Map<string, string>
}) {
  const fulfillmentType = getOrderFulfillmentType(order)
  const isPickup = fulfillmentType === 'pickup'
  const isDelivery = fulfillmentType === 'delivery'
  const isCancelled = order.status === 'cancelled'

  const pickupCode = isPickup && !isCancelled ? formatPickupCode(order.orderId) : null
  const slotLabel = isPickup ? formatSlotRange(slots, order.pickupSlotId) : null
  const amountDue =
    isPickup && order.paymentStatus === 'unpaid' && !isCancelled ? order.total : null

  // Tối đa 2 dòng hiển thị, phần còn lại gộp thành "+ N món khác"
  const MAX_VISIBLE = 2
  const visibleItems = order.items.slice(0, MAX_VISIBLE)
  const hiddenCount = order.items.length - MAX_VISIBLE

  return (
    <article className="order-card-v2">
      {/* Header */}
      <div className="order-card-v2__header">
        <div className="order-card-v2__header-left">
          <span className="order-card-v2__id">{order.orderId}</span>
          <span className="order-card-v2__date">{formatDate(order.createdAt)}</span>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {/* Body */}
      <div className="order-card-v2__body">
        {/* Thông tin hình thức nhận */}
        <div className="order-card-v2__fulfillment">
          {isPickup && (
            <>
              <span className="order-card-v2__fulfillment-type">🏪 Nhận tại quầy</span>
              {order.pickupDate && (
                <span className="order-card-v2__fulfillment-detail">
                  Ngày: <strong>{order.pickupDate}</strong>
                </span>
              )}
              {slotLabel && (
                <span className="order-card-v2__fulfillment-detail">
                  Khung giờ: <strong>{slotLabel}</strong>
                </span>
              )}
              {pickupCode && (
                <span className="order-card-v2__fulfillment-detail">
                  Mã: <strong className="order-card-v2__pickup-code">{pickupCode}</strong>
                </span>
              )}
            </>
          )}
          {isDelivery && (
            <>
              <span className="order-card-v2__fulfillment-type">🚚 Giao tận nơi</span>
              {order.estimatedDelivery && (
                <span className="order-card-v2__fulfillment-detail">
                  ETA: <strong>{formatEta(order.estimatedDelivery.earliestAt)}–{formatEta(order.estimatedDelivery.latestAt)}</strong>
                </span>
              )}
              {!order.estimatedDelivery && order.customer.address && (
                <span className="order-card-v2__fulfillment-detail">
                  {order.customer.address}
                </span>
              )}
            </>
          )}
          {!isPickup && !isDelivery && (
            <span className="order-card-v2__fulfillment-type">Đơn hàng</span>
          )}
        </div>

        {/* Danh sách món */}
        <ul className="order-card-v2__items" aria-label="Danh sách món">
          {visibleItems.map((item) => {
            const imgSrc = productImageMap.get(item.productId) ?? ''
            return (
              <li key={item.itemId} className="order-card-v2__item">
                <DishImage
                  src={imgSrc}
                  name={item.productName}
                  className="order-card-v2__item-img"
                />
                <div className="order-card-v2__item-info">
                  <span className="order-card-v2__item-name">{item.productName}</span>
                  {item.selectedOptions.length > 0 && (
                    <span className="order-card-v2__item-addons">
                      {item.selectedOptions.map((opt) => opt.name).join(', ')}
                    </span>
                  )}
                </div>
                <div className="order-card-v2__item-right">
                  <span className="order-card-v2__item-qty">×{item.quantity}</span>
                  <span className="order-card-v2__item-total">{formatPrice(item.lineTotal)}</span>
                </div>
              </li>
            )
          })}
          {hiddenCount > 0 && (
            <li className="order-card-v2__items-more">
              + {hiddenCount} món khác
            </li>
          )}
        </ul>

        {/* Footer */}
        <div className="order-card-v2__footer">
          <div className="order-card-v2__total-block">
            <span className="order-card-v2__total">{formatPrice(order.total)}</span>
            {amountDue !== null && (
              <span className="order-card-v2__amount-due">
                Thanh toán tại quầy: {formatPrice(amountDue)}
              </span>
            )}
          </div>
          <Link
            to={`${baseUrl}/${encodeURIComponent(order.orderId)}`}
            state={{ fromMenu: menuHref }}
            className="order-card-v2__detail-btn"
          >
            Xem chi tiết
          </Link>
        </div>
      </div>
    </article>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function OrdersPage() {
  const menuHref = useMenuHref()
  const { pathname } = useLocation()
  const insideAccount = pathname.startsWith('/account')
  const baseUrl = insideAccount ? '/account/orders' : '/orders'
  const [searchParams, setSearchParams] = useSearchParams()

  usePageTitle('Lịch sử đơn hàng')

  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const userId = useAppSelector(selectCurrentUserId)
  const { products } = useAppSelector(selectCatalog)

  const { orders, apiError, loading } = useOrders(isAuthenticated ? userId : null)
  const { slots } = usePickupSlots()

  // Map productId → image src để hiển thị ảnh trong card
  const productImageMap = useMemo(
    () => new Map(products.map((p) => [p.id, p.image ?? ''])),
    [products],
  )

  // ── Bộ lọc ──────────────────────────────────────────────────────────────
  const statusFilter = STATUS_OPTIONS.find((item) => item.value === searchParams.get('status'))?.value ?? 'all'
  const fulfillmentFilter = FULFILLMENT_OPTIONS.find((item) => item.value === searchParams.get('fulfillment'))?.value ?? 'all'
  const rawPage = searchParams.get('page') ?? '1'
  const page = /^\d+$/.test(rawPage) && Number.isSafeInteger(Number(rawPage)) && Number(rawPage) > 0 ? Number(rawPage) : 1

  // Sắp xếp mới nhất trước
  const sortedOrders = useMemo(
    () => [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [orders],
  )

  const filteredOrders = useMemo(() => {
    return sortedOrders.filter((order) => {
      const matchStatus = statusFilter === 'all' || order.status === statusFilter
      const fulfillment = getOrderFulfillmentType(order)
      const matchFulfillment =
        fulfillmentFilter === 'all' ||
        (fulfillmentFilter === 'pickup' && fulfillment === 'pickup') ||
        (fulfillmentFilter === 'delivery' && fulfillment === 'delivery')
      return matchStatus && matchFulfillment
    })
  }, [sortedOrders, statusFilter, fulfillmentFilter])

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredOrders.slice(start, start + PAGE_SIZE)
  }, [filteredOrders, safePage])

  function updateFilters(status: StatusFilter, fulfillment: FulfillmentFilter, nextPage: number) {
    const next = new URLSearchParams(searchParams)
    if (status === 'all') next.delete('status')
    else next.set('status', status)
    if (fulfillment === 'all') next.delete('fulfillment')
    else next.set('fulfillment', fulfillment)
    if (nextPage <= 1) next.delete('page')
    else next.set('page', String(nextPage))
    setSearchParams(next)
  }

  function setPage(nextPage: number) { updateFilters(statusFilter, fulfillmentFilter, nextPage) }
  function changeStatusFilter(value: StatusFilter) { updateFilters(value, fulfillmentFilter, 1) }
  function changeFulfillmentFilter(value: FulfillmentFilter) {
    updateFilters(statusFilter, value, 1)
  }

  function clearFilters() { updateFilters('all', 'all', 1) }

  useEffect(() => {
    if (loading) return
    const next = new URLSearchParams(searchParams)
    if (statusFilter === 'all') next.delete('status')
    if (fulfillmentFilter === 'all') next.delete('fulfillment')
    if (safePage === 1) next.delete('page')
    else next.set('page', String(safePage))
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true })
  }, [loading, statusFilter, fulfillmentFilter, safePage, searchParams, setSearchParams])

  // ── Unauthenticated ──────────────────────────────────────────────────────
  if (!isAuthenticated || !userId) {
    return (
      <section className="orders-page">
        <Breadcrumb items={[{ label: 'Lịch sử đơn hàng' }]} />
        <div className="orders-page__heading">
          <h1>Lịch sử đơn hàng</h1>
        </div>
        <div className="orders-empty-v2">
          <span className="orders-empty-v2__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="7" r="4" />
              <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
            </svg>
          </span>
          <h2>Bạn chưa đăng nhập</h2>
          <p>Vui lòng đăng nhập để xem lịch sử đơn hàng.</p>
          <Link to="/login" state={{ returnTo: '/orders' }} className="orders-empty-v2__cta site-button site-button--primary">
            Đăng nhập
          </Link>
        </div>
      </section>
    )
  }

  // ── Authenticated render ─────────────────────────────────────────────────
  return (
    <section className="orders-page">
      {!insideAccount && <Breadcrumb items={[{ label: 'Lịch sử đơn hàng' }]} />}

      {/* Page heading */}
      <div className="orders-page__heading">
        <div>
          {!insideAccount && <h1 className="orders-page__section-title">Đơn hàng của tôi</h1>}
          {orders.length > 0 && (
            <p className="orders-page__count">{orders.length} đơn hàng</p>
          )}
        </div>
        <Link to={menuHref} className="site-button orders-page__menu-link">
          Tiếp tục xem thực đơn →
        </Link>
      </div>

      {apiError && (
        <p className="orders-page__api-note" role="status">{apiError}</p>
      )}

      {/* Bộ lọc */}
      {orders.length > 0 && (
        <div className="orders-filter">
          <div className="orders-filter__group">
            <span className="orders-filter__label">Trạng thái</span>
            <div className="orders-filter__buttons" role="group" aria-label="Lọc theo trạng thái">
              {STATUS_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  className={`orders-filter__btn${statusFilter === value ? ' is-active' : ''}`}
                  onClick={() => changeStatusFilter(value)}
                  aria-pressed={statusFilter === value}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="orders-filter__group">
            <span className="orders-filter__label">Hình thức nhận món</span>
            <div className="orders-filter__buttons" role="group" aria-label="Lọc theo hình thức nhận">
              {FULFILLMENT_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  className={`orders-filter__btn${fulfillmentFilter === value ? ' is-active' : ''}`}
                  onClick={() => changeFulfillmentFilter(value)}
                  aria-pressed={fulfillmentFilter === value}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length > 0 && (
            <p className="orders-filter__result" role="status">
              {filteredOrders.length} đơn phù hợp
            </p>
          )}
        </div>
      )}

      {/* Empty: chưa có đơn nào */}
      {orders.length === 0 && (
        <div className="orders-empty-v2">
          <span className="orders-empty-v2__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 8h16l1 13H3L4 8Z" />
              <path d="M8 10V6a4 4 0 0 1 8 0v4" />
            </svg>
          </span>
          <h2>Chưa có đơn hàng nào</h2>
          <p>Bắt đầu đặt món và đơn hàng của bạn sẽ xuất hiện ở đây.</p>
          <Link to={menuHref} className="orders-empty-v2__cta site-button site-button--primary">
            Xem thực đơn
          </Link>
        </div>
      )}

      {/* Empty: lọc không có kết quả */}
      {orders.length > 0 && filteredOrders.length === 0 && (
        <div className="orders-empty-v2">
          <span className="orders-empty-v2__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 5 5" />
            </svg>
          </span>
          <h2>Không có đơn phù hợp</h2>
          <p>Không tìm thấy đơn hàng khớp với bộ lọc hiện tại.</p>
          <button type="button" className="orders-empty-v2__cta site-button" onClick={clearFilters}>
            Bỏ bộ lọc
          </button>
        </div>
      )}

      {/* Danh sách đơn */}
      {pagedOrders.length > 0 && (
        <div className="orders-list">
          {pagedOrders.map((order) => (
            <OrderCard
              key={order.orderId}
              order={order}
              baseUrl={baseUrl}
              menuHref={menuHref}
              slots={slots}
              productImageMap={productImageMap}
            />
          ))}
        </div>
      )}

      {/* Phân trang — tái dùng class menu-pagination */}
      {totalPages > 1 && filteredOrders.length > 0 && (
        <div className="menu-pagination">
          <p className="menu-pagination__info">
            Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredOrders.length)} / {filteredOrders.length} đơn
          </p>

          <nav aria-label="Phân trang đơn hàng">
            <ul className="menu-pagination__pages">
              <li>
                <button
                  type="button"
                  className="menu-pagination__btn"
                  onClick={() => setPage(safePage - 1)}
                  disabled={safePage === 1}
                  aria-label="Trang trước"
                >
                  ‹
                </button>
              </li>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    className={`menu-pagination__btn${p === safePage ? ' is-active' : ''}`}
                    onClick={() => setPage(p)}
                    aria-current={p === safePage ? 'page' : undefined}
                  >
                    {p}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="menu-pagination__btn"
                  onClick={() => setPage(safePage + 1)}
                  disabled={safePage === totalPages}
                  aria-label="Trang sau"
                >
                  ›
                </button>
              </li>
            </ul>
          </nav>

          <div aria-hidden="true" />
        </div>
      )}
    </section>
  )
}

export default OrdersPage
