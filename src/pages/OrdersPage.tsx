import { Link, useLocation } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import { useMenuHref } from '@/app/useMenuHref'
import { selectCurrentUserId, selectIsAuthenticated } from '@/features/auth/authSlice'
import { useOrders } from '@/features/orders/useOrders'
import { getOrderFulfillmentType } from '@/features/orders/orderValidation'
import { formatPickupCode } from '@/features/orders/pickupCode'
import { usePickupSlots, formatSlotRange } from '@/features/pickup/usePickupSlots'
import type { Order, OrderStatus, PickupSlot } from '@/models'
import Breadcrumb from '@/components/Breadcrumb'
import '@/styles/orders.scss'

const breadcrumb = [{ label: 'Lịch sử mua hàng' }]

const priceFormatter = new Intl.NumberFormat('vi-VN')
function formatPrice(price: number) {
  return priceFormatter.format(price) + 'đ'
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

const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Đã đặt',
  completed: 'Hoàn tất',
  cancelled: 'Đã hủy',
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`order-card__status order-card__status--${status}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}

function OrderCard({
  order,
  menuHref,
  baseUrl,
  slots,
}: {
  order: Order
  menuHref: string
  baseUrl: string
  slots: PickupSlot[]
}) {
  const fulfillmentType = getOrderFulfillmentType(order)
  const isPickup = fulfillmentType === 'pickup'
  const isDelivery = fulfillmentType === 'delivery'
  const isCancelled = order.status === 'cancelled'

  const pickupCode = isPickup && !isCancelled ? formatPickupCode(order.orderId) : null
  const slotLabel = isPickup ? formatSlotRange(slots, order.pickupSlotId) : null
  const amountDue =
    isPickup && order.paymentStatus === 'unpaid' && !isCancelled ? order.total : null

  return (
    <article className="order-card">
      <div className="order-card__header">
        <div>
          <div className="order-card__id">{order.orderId}</div>
          <div className="order-card__date">{formatDate(order.createdAt)}</div>
        </div>
        <div className="order-card__header-right">
          {isPickup && <span className="order-card__fulfillment order-card__fulfillment--pickup">🏪 Click &amp; Collect</span>}
          {isDelivery && <span className="order-card__fulfillment order-card__fulfillment--delivery">🚚 Giao hàng</span>}
          <StatusBadge status={order.status} />
        </div>
      </div>

      {/* Thông tin nhận hàng theo loại đơn */}
      {isPickup && (
        <div className="order-card__fulfillment-info">
          {order.pickupDate && (
            <span>
              📅 Ngày nhận: <strong>{order.pickupDate}</strong>
            </span>
          )}
          {slotLabel && <span> • Giờ nhận: <strong>{slotLabel}</strong></span>}
          {pickupCode && (
            <span className="order-card__pickup-code-wrap">
              {' '}• Mã nhận: <strong className="order-card__pickup-code">{pickupCode}</strong>
            </span>
          )}
        </div>
      )}
      {isDelivery && order.customer.address && (
        <div className="order-card__fulfillment-info">
          <span>📍 {order.customer.address}</span>
        </div>
      )}

      <div className="order-card__items">
        {order.items.map((item) => (
          <div key={item.itemId} className="order-card__item-row">
            <span>{item.productName} × {item.quantity}</span>
            <span>{formatPrice(item.lineTotal)}</span>
          </div>
        ))}
      </div>

      <div className="order-card__footer">
        <span className="order-card__total">
          Tổng: {formatPrice(order.total)}
          {amountDue !== null && (
            <em className="order-card__amount-due">
              {' '}— cần trả tại quầy: {formatPrice(amountDue)}
            </em>
          )}
        </span>
        <Link to={`${baseUrl}/${encodeURIComponent(order.orderId)}`} state={{ fromMenu: menuHref }} className="order-card__view-link">
          Xem chi tiết →
        </Link>
      </div>
    </article>
  )
}

function OrdersPage() {
  const menuHref = useMenuHref()
  const { pathname } = useLocation()
  const baseUrl = pathname.startsWith('/account') ? '/account/orders' : '/orders'
  usePageTitle('Lịch sử mua hàng')
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const userId = useAppSelector(selectCurrentUserId)

  const { orders, apiError } = useOrders(isAuthenticated ? userId : null)
  const { slots } = usePickupSlots()

  if (!isAuthenticated || !userId) {
    return (
      <section className="orders-page">
        <Breadcrumb items={breadcrumb} />
        <div className="orders-page__header">
          <h1>Lịch sử mua hàng</h1>
        </div>
        <div className="orders-empty">
          <div className="orders-empty__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.2">
              <circle cx="12" cy="7" r="4" />
              <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
            </svg>
          </div>
          <h2>Bạn chưa đăng nhập</h2>
          <p>Vui lòng đăng nhập để xem lịch sử mua hàng.</p>
          <Link
            to="/login"
            state={{ returnTo: '/orders' }}
            className="site-button site-button--primary"
          >
            Đăng nhập
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="orders-page">
      <Breadcrumb items={breadcrumb} />
      <div className="orders-page__header">
        <h1>Lịch sử mua hàng</h1>
      </div>

      {apiError && <p className="orders-page__api-note" role="status">{apiError}</p>}

      {orders.length === 0 ? (
        <div className="orders-empty">
          <div className="orders-empty__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M4 8h16l1 13H3L4 8Z" />
              <path d="M8 10V6a4 4 0 0 1 8 0v4" />
            </svg>
          </div>
          <h2>Chưa có đơn hàng nào</h2>
          <p>Bắt đầu đặt món và đơn hàng của bạn sẽ xuất hiện ở đây.</p>
          <Link to={menuHref} className="site-button site-button--primary">
            Khám phá thực đơn →
          </Link>
        </div>
      ) : (
        <div>
          {orders.map((order) => (
            <OrderCard key={order.orderId} order={order} menuHref={menuHref} baseUrl={baseUrl} slots={slots} />
          ))}
        </div>
      )}
    </section>
  )
}

export default OrdersPage
