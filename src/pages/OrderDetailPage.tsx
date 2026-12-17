import { useCallback, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import { useMenuHref } from '@/app/useMenuHref'
import { selectCurrentUserId } from '@/features/auth/authSlice'
import { cancelOrderForUser, confirmOrderForUser } from '@/features/orders/orderSync'
import { getOrderFulfillmentType } from '@/features/orders/orderValidation'
import { useOrders } from '@/features/orders/useOrders'
import { formatPickupCode } from '@/features/orders/pickupCode'
import { usePickupSlots, formatSlotRange } from '@/features/pickup/usePickupSlots'
import type { Order, OrderStatus } from '@/models'
import Breadcrumb from '@/components/Breadcrumb'
import '@/styles/orders.scss'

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
  placed: 'Đã đặt (chờ xác nhận)',
  completed: 'Hoàn tất',
  cancelled: 'Đã hủy',
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`order-detail__status-badge order-detail__status-badge--${status}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}

// ─── Confirm Dialog ────────────────────────────────────────────────────────────

type ConfirmDialogProps = {
  dialogRef: React.RefObject<HTMLDialogElement | null>
  title: string
  description: string
  confirmLabel: string
  confirmVariant: 'cancel' | 'confirm'
  onConfirm: () => void
}

function ConfirmDialog({
  dialogRef,
  title,
  description,
  confirmLabel,
  confirmVariant,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClose={(e) => {
        if (e.currentTarget.returnValue === 'confirm') onConfirm()
      }}
    >
      <h2 id="confirm-dialog-title">{title}</h2>
      <p id="confirm-dialog-desc">{description}</p>
      <form method="dialog">
        <button type="submit" value="cancel" className="site-button">
          Quay lại
        </button>
        <button
          type="submit"
          value="confirm"
          className={`order-detail__action-btn order-detail__action-btn--${confirmVariant}`}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  )
}

// ─── OrderDetailPage ───────────────────────────────────────────────────────────

function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>()
  const currentUserId = useAppSelector(selectCurrentUserId)
  return <OrderDetails key={`${currentUserId}:${orderId}`} orderId={orderId} currentUserId={currentUserId} />
}

function OrderDetails({ orderId, currentUserId }: { orderId: string | undefined; currentUserId: number | null }) {
  const menuHref = useMenuHref()
  const { pathname } = useLocation()
  const ordersBaseUrl = pathname.startsWith('/account') ? '/account/orders' : '/orders'
  const ordersListUrl = ordersBaseUrl

  const { orders, refresh } = useOrders(currentUserId)
  const { slots } = usePickupSlots()
  const [cancelledOrder, setCancelledOrder] = useState<Order | null>(null)
  const order = cancelledOrder ?? orders.find((saved) => saved.orderId === orderId) ?? null

  usePageTitle(order ? `Đơn hàng ${order.orderId}` : 'Chi tiết đơn hàng')

  const cancelDialogRef = useRef<HTMLDialogElement>(null)
  const confirmDialogRef = useRef<HTMLDialogElement>(null)
  const [updating, setUpdating] = useState(false)
  const [updateError, setUpdateError] = useState('')
  const updatingRef = useRef(false)

  /**
   * Hủy đơn: cập nhật API trước (giải phóng số phần đã đặt trong khung giờ),
   * sau đó cập nhật LocalStorage và trừ điểm uy tín.
   * Đơn demo (chỉ có local) bỏ qua bước API.
   */
  const handleCancel = useCallback(async () => {
    if (!orderId || !order || currentUserId === null || updatingRef.current) return
    updatingRef.current = true
    setUpdating(true)
    setUpdateError('')
    try {
      const result = await cancelOrderForUser(order, currentUserId)
      setCancelledOrder(result.order)
      setUpdateError(!result.cacheSaved || !result.reputationSaved
        ? 'Đơn đã được hủy. Trình duyệt chưa lưu đầy đủ dữ liệu cục bộ; vui lòng tải lại khi có thể lưu dữ liệu.' : '')
      refresh()
    } catch (error) {
      setUpdateError(error instanceof Error ? `Chưa xác nhận hủy đơn: ${error.message}` : 'Chưa thể hủy đơn. Vui lòng thử lại.')
    } finally {
      updatingRef.current = false
      setUpdating(false)
    }
  }, [orderId, currentUserId, order, refresh])

  const handleConfirm = useCallback(async () => {
    if (!orderId || !order || currentUserId === null || updatingRef.current) return
    updatingRef.current = true
    setUpdating(true)
    setUpdateError('')
    try {
      const result = await confirmOrderForUser(order, currentUserId)
      setCancelledOrder(result.order)
      setUpdateError(!result.cacheSaved || !result.reputationSaved
        ? 'Đơn đã được xác nhận. Trình duyệt chưa lưu đầy đủ dữ liệu cục bộ; vui lòng tải lại.' : '')
      refresh()
    } catch (error) {
      setUpdateError(error instanceof Error ? `Chưa xác nhận được: ${error.message}` : 'Chưa thể xác nhận. Vui lòng thử lại.')
    } finally {
      updatingRef.current = false
      setUpdating(false)
    }
  }, [orderId, currentUserId, order, refresh])

  // ── Không tìm thấy đơn ──────────────────────────────────────────────────────
  if (!order) {
    return (
      <section className="orders-page">
        <Breadcrumb items={[{ label: 'Lịch sử mua hàng', to: ordersListUrl }, { label: 'Chi tiết đơn hàng' }]} />
        <div className="order-detail__not-found">
          <h1>Không tìm thấy đơn hàng</h1>
          <p>Mã đơn không tồn tại hoặc không thuộc tài khoản đang đăng nhập.</p>
          <Link to={ordersListUrl} state={{ fromMenu: menuHref }} className="site-button site-button--primary" style={{ marginTop: 8 }}>
            Về lịch sử mua hàng
          </Link>
        </div>
      </section>
    )
  }

  // ── Đơn không thuộc tài khoản hiện tại ─────────────────────────────────────
  if (order.userId !== currentUserId) {
    return (
      <section className="orders-page">
        <Breadcrumb items={[{ label: 'Lịch sử mua hàng', to: ordersListUrl }, { label: 'Chi tiết đơn hàng' }]} />
        <div className="order-detail__not-found">
          <h1>Không có quyền xem đơn hàng này</h1>
          <p>Đơn hàng không thuộc tài khoản đang đăng nhập.</p>
          <Link to={ordersListUrl} state={{ fromMenu: menuHref }} className="site-button site-button--primary" style={{ marginTop: 8 }}>
            Về lịch sử mua hàng
          </Link>
        </div>
      </section>
    )
  }

  const isPlaced = order.status === 'placed'
  const isCompleted = order.status === 'completed'
  const isCancelled = order.status === 'cancelled'

  // Không cho hủy nếu đã thanh toán online thành công.
  const isPaidOnline = order.paymentMethod === 'online' && order.paymentStatus === 'paid'
  const canCancel = isPlaced && !isPaidOnline

  // Cho phép tự xác nhận nhận món/nhận hàng nếu đơn thật đang placed.
  // Đơn demo không hỗ trợ vì không có API thật để cập nhật.
  const canConfirm = isPlaced && !order.demoSeed

  const fulfillmentType = getOrderFulfillmentType(order)
  const isPickup = fulfillmentType === 'pickup'
  const isDelivery = fulfillmentType === 'delivery'

  // Mã nhận món — chỉ dùng cho đơn Pickup chưa hủy.
  const pickupCode = isPickup && !isCancelled ? formatPickupCode(order.orderId) : null

  // Nhãn khung giờ: ưu tiên từ API (slots), fallback về slotId.
  const slotLabel = isPickup ? formatSlotRange(slots, order.pickupSlotId) : null

  // Số tiền cần thanh toán tại quầy: chỉ áp dụng đơn Pickup chưa thanh toán.
  const amountDue =
    isPickup && order.paymentStatus === 'unpaid' && !isCancelled
      ? order.total
      : null

  const paymentMethodLabel =
    order.paymentMethod === 'cod' ? 'COD (thanh toán khi nhận)' :
    order.paymentMethod === 'pay_at_counter' || order.paymentMethod === 'counter' ? 'Thanh toán tại quầy' :
    order.paymentMethod

  const paymentStatusLabel =
    order.paymentStatus === 'paid' ? 'Đã thanh toán' :
    order.paymentStatus === 'unpaid' ? 'Chưa thanh toán' :
    null

  return (
    <section className="orders-page">
      <Breadcrumb
        items={[
          { label: 'Lịch sử mua hàng', to: ordersListUrl },
          { label: order.orderId },
        ]}
      />

      <div className="orders-page__header">
        <h1>Chi tiết đơn hàng</h1>
      </div>

      <div className="order-detail__layout">
        {/* Cột trái: thông tin đơn */}
        <div>
          {/* Thẻ thông tin nhận hàng */}
          <div className="order-detail__card">
            <h2 className="order-detail__card-title">
              {isPickup ? '🏪 Thông tin Click & Collect' : isDelivery ? '🚚 Thông tin giao hàng' : 'Thông tin đơn hàng'}
            </h2>
            <div className="order-detail__divider" />
            <dl>
              <div className="order-detail__info-row">
                <dt>Mã đơn</dt>
                <dd>{order.orderId}</dd>
              </div>
              <div className="order-detail__info-row">
                <dt>Ngày đặt</dt>
                <dd>{formatDate(order.createdAt)}</dd>
              </div>

              {/* Pickup-specific */}
              {isPickup && (
                <>
                  {order.pickupDate && (
                    <div className="order-detail__info-row">
                      <dt>Ngày nhận</dt>
                      <dd>{order.pickupDate}</dd>
                    </div>
                  )}
                  {slotLabel && (
                    <div className="order-detail__info-row">
                      <dt>Khung giờ nhận</dt>
                      <dd>{slotLabel}</dd>
                    </div>
                  )}
                  {pickupCode && (
                    <div className="order-detail__info-row order-detail__info-row--highlight">
                      <dt>Mã nhận món</dt>
                      <dd>
                        <span className="order-detail__pickup-code" aria-label={`Mã nhận món: ${pickupCode}`}>
                          {pickupCode}
                        </span>
                        <span className="order-detail__pickup-code-hint">Trình mã này tại quầy để nhận món</span>
                      </dd>
                    </div>
                  )}
                  {amountDue !== null && (
                    <div className="order-detail__info-row order-detail__info-row--amount-due">
                      <dt>Cần thanh toán tại quầy</dt>
                      <dd className="order-detail__amount-due">{formatPrice(amountDue)}</dd>
                    </div>
                  )}
                  <div className="order-detail__info-row">
                    <dt>Quầy nhận</dt>
                    <dd>Quầy LunchGo</dd>
                  </div>
                  <div className="order-detail__info-row">
                    <dt>Tên khách</dt>
                    <dd>{order.customer.customerName}</dd>
                  </div>
                  <div className="order-detail__info-row">
                    <dt>Điện thoại</dt>
                    <dd>{order.customer.phone}</dd>
                  </div>
                </>
              )}

              {/* Delivery-specific / legacy COD */}
              {(isDelivery || !isPickup) && (
                <>
                  <div className="order-detail__info-row">
                    <dt>Họ và tên</dt>
                    <dd>{order.customer.customerName}</dd>
                  </div>
                  <div className="order-detail__info-row">
                    <dt>Điện thoại</dt>
                    <dd>{order.customer.phone}</dd>
                  </div>
                  {order.customer.address && (
                    <div className="order-detail__info-row">
                      <dt>Địa chỉ</dt>
                      <dd>{order.customer.address}</dd>
                    </div>
                  )}
                  {order.customer.note && (
                    <div className="order-detail__info-row">
                      <dt>Ghi chú</dt>
                      <dd>{order.customer.note}</dd>
                    </div>
                  )}
                  {isDelivery && order.estimatedDelivery && (
                    <div className="order-detail__info-row">
                      <dt>Thời gian dự kiến</dt>
                      <dd>
                        {formatDate(order.estimatedDelivery.earliestAt)}
                        {' – '}
                        {formatDate(order.estimatedDelivery.latestAt)}
                      </dd>
                    </div>
                  )}
                </>
              )}

              <div className="order-detail__info-row">
                <dt>Phương thức thanh toán</dt>
                <dd>{paymentMethodLabel}</dd>
              </div>
              {paymentStatusLabel && (
                <div className="order-detail__info-row">
                  <dt>Trạng thái thanh toán</dt>
                  <dd className={`order-detail__payment-status order-detail__payment-status--${order.paymentStatus}`}>
                    {paymentStatusLabel}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Danh sách món */}
          <div className="order-detail__card">
            <h2 className="order-detail__card-title">Các món đã đặt</h2>
            <div className="order-detail__divider" />

            {order.items.map((item) => (
              <div key={item.itemId} className="order-detail__item-row">
                <div>
                  <div className="order-detail__item-name">
                    {item.productName}
                  </div>
                  <div className="order-detail__item-qty">
                    {formatPrice(item.unitPrice)} × {item.quantity}
                  </div>
                  {item.selectedOptions.length > 0 && (
                    <div className="order-detail__item-options">
                      {item.selectedOptions.map((opt) => (
                        <p key={opt.id}>
                          {opt.name}
                          {opt.additionalPrice > 0
                            ? ` (+${formatPrice(opt.additionalPrice)})`
                            : ''}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
                <strong>{formatPrice(item.lineTotal)}</strong>
              </div>
            ))}

            {/* Tổng tiền */}
            <div className="order-detail__price-row">
              <span>Tạm tính</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {order.discount > 0 && order.voucherCode && (
              <div className="order-detail__price-row order-detail__price-row--discount">
                <span>Giảm giá ({order.voucherCode})</span>
                <span>−{formatPrice(order.discount)}</span>
              </div>
            )}
            <div className="order-detail__price-row order-detail__price-row--total">
              <span>Tổng cộng</span>
              <strong>{formatPrice(order.total)}</strong>
            </div>

            {/* Nhắc số tiền cần thanh toán (lặp lại nhẹ bên dưới danh sách) */}
            {amountDue !== null && (
              <div className="order-detail__due-summary">
                <span>💳 Thanh toán tại quầy</span>
                <strong className="order-detail__amount-due">{formatPrice(amountDue)}</strong>
              </div>
            )}
          </div>

          <Link to={ordersListUrl} state={{ fromMenu: menuHref }} className="order-detail__back">
            ← Quay về lịch sử mua hàng
          </Link>
        </div>

        {/* Cột phải: trạng thái và hành động */}
        <div>
          <div className="order-detail__status-card">
            <h2 className="order-detail__status-title">Trạng thái đơn hàng</h2>
            <StatusBadge status={order.status} />
            {updateError && <p className="order-detail__error" role="alert">{updateError}</p>}

            <div className="order-detail__status-time">
              {isPlaced && <p>Đặt lúc: {formatDate(order.createdAt)}</p>}
              {isCompleted && order.completedAt && (
                <p>Hoàn tất lúc: {formatDate(order.completedAt)}</p>
              )}
              {isCancelled && order.cancelledAt && (
                <p>Đã hủy lúc: {formatDate(order.cancelledAt)}</p>
              )}
            </div>

            {/* Nút hành động: CHỈ cho phép hủy đơn — không tự xác nhận nhận món */}
            {canCancel && (
              <div className="order-detail__actions">
                <button
                  type="button"
                  className="order-detail__action-btn order-detail__action-btn--cancel"
                  disabled={updating}
                  onClick={() => cancelDialogRef.current?.showModal()}
                >
                  Hủy đơn hàng
                </button>
              </div>
            )}

            {isPaidOnline && isPlaced && (
              <div className="order-detail__notice">
                Đơn hàng đã được thanh toán online và không thể hủy.
              </div>
            )}

            {/* Nút xác nhận đã nhận món / đã nhận hàng */}
            {canConfirm && (
              <div className="order-detail__actions">
                <button
                  type="button"
                  className="order-detail__action-btn order-detail__action-btn--confirm"
                  disabled={updating}
                  onClick={() => confirmDialogRef.current?.showModal()}
                >
                  {isPickup ? '✅ Xác nhận đã nhận món' : '✅ Xác nhận đã nhận hàng'}
                </button>
              </div>
            )}

            {/* Liên kết đánh giá sau khi đơn hoàn tất */}
            {isCompleted && (
              <div className="order-detail__actions">
                {order.items.map((item) => (
                  <Link
                    key={item.productId}
                    to={`/product/${encodeURIComponent(item.productId)}#reviews`}
                    state={{ fromMenu: menuHref }}
                    className="order-detail__action-btn order-detail__action-btn--review"
                  >
                    Đánh giá: {item.productName}
                  </Link>
                ))}
              </div>
            )}

            {(isCompleted || isCancelled) && (
              <div className="order-detail__notice">
                Đơn hàng đã kết thúc và không thể thay đổi trạng thái.
              </div>
            )}

            {/* Nhắc mã nhận món trong cột phải cho dễ thấy */}
            {pickupCode && isPlaced && (
              <div className="order-detail__pickup-code-panel">
                <p className="order-detail__pickup-code-label">Mã nhận món</p>
                <p className="order-detail__pickup-code order-detail__pickup-code--large">{pickupCode}</p>
                <p className="order-detail__pickup-code-hint">Trình mã này tại quầy khi đến nhận</p>
              </div>
            )}
          </div>


        </div>
      </div>

      {/* Dialog xác nhận hủy */}
      <ConfirmDialog
        dialogRef={cancelDialogRef}
        title="Hủy đơn hàng này?"
        description="Đơn hàng sẽ bị hủy và không thể thay đổi lại. Điểm uy tín có thể bị trừ."
        confirmLabel="Hủy đơn"
        confirmVariant="cancel"
        onConfirm={handleCancel}
      />

      {/* Dialog xác nhận đã nhận */}
      <ConfirmDialog
        dialogRef={confirmDialogRef}
        title={isPickup ? 'Xác nhận đã nhận món?' : 'Xác nhận đã nhận hàng?'}
        description={
          isPickup
            ? 'Bạn xác nhận đã đến quầy nhận món thành công. Đơn sẽ chuyển sang Hoàn tất và không thể thay đổi.'
            : 'Bạn xác nhận đã nhận hàng thành công. Đơn sẽ chuyển sang Hoàn tất và không thể thay đổi.'
        }
        confirmLabel={isPickup ? 'Đã nhận món' : 'Đã nhận hàng'}
        confirmVariant="confirm"
        onConfirm={handleConfirm}
      />
    </section>
  )
}

export default OrderDetailPage
