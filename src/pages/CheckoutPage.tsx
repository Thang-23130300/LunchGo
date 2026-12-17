import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, Navigate, useNavigate, useOutletContext, useRevalidator, useSearchParams } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { store } from '@/app/store'
import { saveCart } from '@/features/cart/cartStorage'
import { getBrowserStorage } from '@/utils/safeStorage'
import { usePageTitle } from '@/app/usePageTitle'
import ActionToast from '@/components/ActionToast'
import { useActionToast } from '@/components/useActionToast'
import DishImage from '@/components/DishImage'
import { formatPickupCode } from '@/features/orders/pickupCode'
import Breadcrumb from '@/components/Breadcrumb'
import CartEmptyState from '@/components/CartEmptyState'
import { clearCart, increaseQuantity, decreaseQuantity, removeFromCart, applyVoucher, removeVoucher } from '@/features/cart/cartSlice'
import { selectCartSummary } from '@/features/cart/cartSummary'
import { selectCatalog } from '@/features/catalog/catalogSlice'
import { fetchUserProfile, restoreSession, selectAuth, selectCurrentUser, selectCurrentUserId } from '@/features/auth/authSlice'
import { getAccountContact } from '@/features/account/accountProfile'
import { buildLoginHref } from '@/features/auth/loginForm'
import { createPickupOrder, createDeliveryOrder } from '@/api'
import { useDeliveryEstimate } from '@/features/checkout/useDeliveryEstimate'
import { addOrder } from '@/features/orders/orderStorage'
import { useOrders } from '@/features/orders/useOrders'
import { useReputation } from '@/features/reputation/useReputation'
import { refreshReputationFromOrders } from '@/features/reputation/reputationSync'
import { formatSlotRange, usePickupSlots } from '@/features/pickup/usePickupSlots'
import { isUserBanned } from '@/features/reputation/reputationStorage'
import { isCartItemTypesValid } from '@/features/reputation/reputationRules'
import { getReputation } from '@/features/reputation/reputationStorage'
import { validateVoucher } from '@/features/cart/voucher'
import type { AppliedVoucher } from '@/models/voucher'
import type { ConfirmedOrder, CustomerInfo, OrderDraftItem } from '@/features/checkout/orderTypes'
import { getCheckoutAttempt, findCheckoutAttempt, clearCheckoutAttempt, generateOrderId } from '@/features/checkout/orderTypes'
import { validateForm } from '@/features/checkout/checkoutValidation'
import { buildPaymentItems } from '@/features/checkout/onlinePayment'
import { getPaymentCartKey, replaceOnlinePayment } from '@/features/checkout/onlinePaymentSlice'
import { getOrderRequestKey } from '@/features/orders/orderValidation'
import { getCartOptionGroups, validateCartOptions } from '@/features/cart/cartOptions'
import PickupForm from '@/features/checkout/PickupForm'
import { usePickupSchedule } from '@/features/checkout/usePickupSchedule'
import DeliveryForm from '@/features/checkout/DeliveryForm'
import 'bootstrap-icons/font/bootstrap-icons.css'
import '@fortawesome/fontawesome-free/css/fontawesome.min.css'
import '@fortawesome/fontawesome-free/css/solid.min.css'
import '../styles/checkout.scss'
import { useSyncExternalStore } from 'react'
import {
  consumeVoucherGrant,
  getPendingVoucherGrants,
  subscribeReputation,
} from '@/features/reputation/reputationStorage'

// ─── helpers ────────────────────────────────────────────────────────────────

function formatPrice(price: number): string {
  return new Intl.NumberFormat('vi-VN').format(price) + 'đ'
}

const EMPTY_INFO: CustomerInfo = { customerName: '', phone: '', address: '', note: '' }

// ─── OrderSummary ─────────────────────────────────────────────────────────────

type OrderSummaryProps = {
  items: OrderDraftItem[]
  images: Record<string, string>
  total: number
  discount: number
  grandTotal: number
  appliedVoucher: AppliedVoucher | undefined
  voucherError: string | undefined
  canCheckout: boolean
  submitting: boolean
  online: boolean
  onIncrease: (productId: string) => void
  onDecrease: (productId: string) => void
  onRemove: (productId: string) => void
  onApplyVoucher: (code: string) => void
  onRemoveVoucher: () => void
}

function OrderSummary({
  items, images, total, discount, grandTotal, appliedVoucher, voucherError, canCheckout, submitting, online,
  onIncrease, onDecrease, onRemove, onApplyVoucher, onRemoveVoucher,
}: OrderSummaryProps) {
  const [voucherInput, setVoucherInput] = useState('')
  const [voucherTouched, setVoucherTouched] = useState(false)

  function handleApply() {
    setVoucherTouched(true)
    if (submitting || !voucherInput.trim()) return
    onApplyVoucher(voucherInput)
  }

  function handleRemove() {
    if (submitting) return
    onRemoveVoucher()
    setVoucherInput('')
    setVoucherTouched(false)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); handleApply() }
  }

  return (
    <aside className="checkout-summary" aria-labelledby="checkout-summary-title">
      <h2 id="checkout-summary-title" className="checkout-summary__title">Tóm tắt đơn hàng</h2>
      <p className="checkout-summary__count">{items.reduce((sum, item) => sum + item.quantity, 0)} sản phẩm · {items.length} dòng món</p>
      <div className="checkout-summary__divider" />

      {items.length === 0 ? (
        <p className="checkout-summary__empty">Chưa có món nào trong giỏ.</p>
      ) : (
        <>
          {items.map((item) => (
            <div key={item.itemId} className="checkout-summary__item">
              <div className="checkout-summary__item-header">
                <DishImage src={images[item.productId] ?? ''} name={item.productName} className="checkout-summary__image" />
                <div className="checkout-summary__item-info">
                  <p className="checkout-summary__item-name">{item.productName}</p>
                  <p className="checkout-summary__item-price">{formatPrice(item.unitPrice - item.selectedOptions.reduce((sum, option) => sum + option.additionalPrice, 0))}</p>
                  {item.selectedOptions.length > 0 && (
                    <div className="checkout-summary__item-options">
                      {item.selectedOptions.map((option) => (
                        <p key={option.id}>
                          {option.name}
                          {option.additionalPrice > 0
                            ? ` (+${formatPrice(option.additionalPrice)})`
                            : ''}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="checkout-summary__item-remove"
                  disabled={submitting}
                  onClick={() => onRemove(item.itemId)}
                  aria-label={`Xóa ${item.productName}`}
                >
                  Xóa
                </button>
              </div>
              <div className="checkout-summary__item-controls">
                <div className="checkout-summary__item-quantity">
                  <button
                    type="button"
                    disabled={submitting || item.quantity <= 1}
                    onClick={() => onDecrease(item.itemId)}
                    aria-label={`Giảm số lượng ${item.productName}`}
                  >
                    −
                  </button>
                  <span aria-live="polite" aria-atomic="true">
                    <span className="visually-hidden">{item.productName}, số lượng: </span>{item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => onIncrease(item.itemId)}
                    aria-label={`Tăng số lượng ${item.productName}`}
                  >
                    +
                  </button>
                </div>
                <span className="checkout-summary__item-linetotal">
                  {formatPrice(item.lineTotal)}
                </span>
              </div>
            </div>
          ))}

          <div className="checkout-summary__pricing">
            {/* Voucher */}
            <div className="checkout-summary__voucher">
              {appliedVoucher ? (
                <div className="checkout-summary__voucher-applied">
                  <div className="checkout-summary__voucher-info">
                    <strong>{appliedVoucher.code}</strong>
                    <span>{appliedVoucher.description}</span>
                  </div>
                  <button
                    type="button"
                    className="checkout-summary__voucher-remove"
                    disabled={submitting}
                    onClick={handleRemove}
                    aria-label={`Bỏ voucher ${appliedVoucher.code}`}
                  >
                    Bỏ
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor="checkout-voucher-input" className="checkout-summary__voucher-label">
                    Mã voucher
                  </label>
                  <div className="checkout-summary__voucher-row">
                    <input
                      id="checkout-voucher-input"
                      type="text"
                      value={voucherInput}
                      placeholder="Nhập mã voucher"
                      autoComplete="off"
                      onChange={(e) => setVoucherInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                    />
                    <button
                      type="button"
                      className="site-button"
                      onClick={handleApply}
                      disabled={submitting || !voucherInput.trim()}
                    >
                      Áp dụng
                    </button>
                  </div>
                  {voucherTouched && voucherError && (
                    <p className="checkout-summary__voucher-error" role="alert">{voucherError}</p>
                  )}
                </>
              )}
            </div>

            <div className="checkout-summary__row">
              <span>Tiền món</span>
              <span>{formatPrice(total - items.reduce((sum, item) => sum + item.quantity * item.selectedOptions.reduce((n, option) => n + option.additionalPrice, 0), 0))}</span>
            </div>
            <div className="checkout-summary__row"><span>Phụ phí</span><span>{formatPrice(items.reduce((sum, item) => sum + item.quantity * item.selectedOptions.reduce((n, option) => n + option.additionalPrice, 0), 0))}</span></div>
            <div className="checkout-summary__row"><span>Tạm tính</span><span>{formatPrice(total)}</span>
            </div>
            {discount > 0 && appliedVoucher && (
              <div className="checkout-summary__row checkout-summary__discount">
                <span>Giảm giá ({appliedVoucher.code})</span>
                <span>−{formatPrice(discount)}</span>
              </div>
            )}

            <div className="checkout-summary__total">
              <span>Tổng cộng</span>
              <strong>{formatPrice(grandTotal)}</strong>
            </div>

            <button
              type="submit"
              form="checkout-form"
              className="checkout-summary__confirm-btn"
              disabled={!canCheckout || submitting}
            >
              {submitting ? <><span className="checkout-spinner" aria-hidden="true" /> Đang xác nhận đơn hàng…</> : online ? 'Tiếp tục thanh toán' : 'Xác nhận đơn hàng'}
            </button>
          </div>
        </>
      )}
    </aside>
  )
}

// ─── FormField ────────────────────────────────────────────────────────────────

// ─── OrderResult ──────────────────────────────────────────────────────────────

type OrderResultProps = {
  order: ConfirmedOrder
  pickupSlotLabel?: string
  menuHref: string
}

function OrderResult({ order, menuHref, pickupSlotLabel }: OrderResultProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <div className="order-result">
      <div className="order-result__container">
        <Breadcrumb items={[{ label: 'Thanh toán' }, { label: 'Kết quả đơn hàng' }]} />

        <div className="order-result__panel">
          <div className="order-result__check-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>

          <h1 ref={headingRef} tabIndex={-1} className="order-result__heading">{order.paymentMethod === 'online' ? 'Thanh toán thành công!' : 'Đặt hàng thành công!'}</h1>
          <p className="order-result__thank-you">Cảm ơn bạn đã lựa chọn LunchGo.</p>


          <div className="order-result__card">
            <div className="order-result__card-header">
              <span className="order-result__card-label">Chi tiết đơn hàng</span>
              <span className="order-result__order-id">{order.orderId}</span>
            </div>

            <dl>
              <div className="order-result__info-row">
                <dt>Họ và tên</dt>
                <dd>{order.customer.customerName}</dd>
              </div>
              <div className="order-result__info-row">
                <dt>Điện thoại</dt>
                <dd>{order.customer.phone}</dd>
              </div>
              <div className="order-result__info-row">
                <dt>{order.fulfillmentType === 'pickup' ? 'Địa điểm nhận món' : 'Địa chỉ'}</dt>
                <dd>{order.fulfillmentType === 'pickup' ? 'Quầy LunchGo' : order.customer.address}</dd>
              </div>
              {order.fulfillmentType === 'pickup' && <>
                <div className="order-result__pickup-code"><span>Mã nhận món</span><strong>{formatPickupCode(order.orderId)}</strong><p>Xuất trình mã tại quầy và đến đúng giờ đã chọn.</p></div>
                <div className="order-result__info-row"><dt>Ngày nhận món</dt><dd>{order.pickupDate}</dd></div>
                <div className="order-result__info-row"><dt>Khung giờ</dt><dd>{pickupSlotLabel ?? order.pickupSlotId}</dd></div>
              </>}
              {order.fulfillmentType === 'delivery' && <div className="order-result__info-row"><dt>Giao hàng dự kiến</dt><dd>{order.estimatedDelivery ? [order.estimatedDelivery.earliestAt, order.estimatedDelivery.latestAt].map(value => new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })).join(' – ') : 'Chưa có ETA'}</dd></div>}
              {order.customer.note && (
                <div className="order-result__info-row">
                  <dt>Ghi chú</dt>
                  <dd>{order.customer.note}</dd>
                </div>
              )}
              <div className="order-result__info-row">
                <dt>Thanh toán</dt>
                <dd>{order.paymentMethod === 'online' ? 'Online (QR demo)' : order.fulfillmentType === 'pickup' ? 'Thanh toán tại quầy' : 'COD'} · {order.paymentStatus === 'paid' ? (order.paymentMethod === 'online' ? 'Đã thanh toán (mô phỏng)' : 'Đã thanh toán') : 'Chưa thanh toán'}</dd>
              </div>
              {order.paymentMethod === 'online' && <>
                <div className="order-result__info-row"><dt>Mã tham chiếu</dt><dd>{order.paymentReference}</dd></div>
                <div className="order-result__info-row"><dt>Thời gian thanh toán</dt><dd>{order.paidAt && new Date(order.paidAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</dd></div>
              </>}
            </dl>
            {order.paymentMethod === 'online' && <p className="order-result__notice">Đã thanh toán mô phỏng. Không cần thanh toán lại khi nhận món.</p>}

            <div className="order-result__items-divider" />

            {order.items.map((item) => (
              <div key={item.itemId} className="order-result__item-row">
                <div>
                  <span>{item.productName} × {item.quantity}</span>
                  {order.paymentMethod === 'online' && item.basePrice !== undefined && <p className="order-result__item-options">
                    Đơn giá {formatPrice(item.unitPrice)}{(item.newDiscountAmount ?? 0) > 0 && ` · Giá gốc món ${formatPrice(item.basePrice)} · Giảm NEW ${formatPrice(item.newDiscountAmount ?? 0)}`}
                  </p>}
                  {item.selectedOptions.length > 0 && (
                    <div className="order-result__item-options">
                      {item.selectedOptions.map((option) => (
                        <p key={option.id}>
                          {option.name}
                          {option.additionalPrice > 0
                            ? ` (+${formatPrice(option.additionalPrice)})`
                            : ''}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
                <strong>{formatPrice(item.lineTotal)}</strong>
              </div>
            ))}

            <div className="order-result__total-row">
              <span>Tạm tính</span>
              <strong>{formatPrice(order.subtotal)}</strong>
            </div>
            {order.discount > 0 && order.voucherCode && (
              <div className="order-result__total-row order-result__discount-row">
                <span>Giảm giá ({order.voucherCode})</span>
                <strong>−{formatPrice(order.discount)}</strong>
              </div>
            )}
            <div className="order-result__total-row order-result__final">
              <span>{order.paymentMethod === 'online' ? 'Tổng đã thanh toán' : order.fulfillmentType === 'pickup' ? 'Số tiền tại quầy' : 'Số tiền COD'}</span>
              <strong>{formatPrice(order.total)}</strong>
            </div>
          </div>

          <div className="order-result__actions">
            {order.userId !== null && <Link to={order.paymentMethod === 'online' ? '/orders' : `/orders/${encodeURIComponent(order.orderId)}`} state={{ fromMenu: menuHref }} className="order-result__view-btn">
              {order.paymentMethod === 'online' ? 'Xem lịch sử đơn hàng' : 'Xem đơn hàng'}
            </Link>}
            <Link to={menuHref} className="order-result__menu-btn">
              Tiếp tục mua hàng →
            </Link>
          </div>

          {order.userId !== null ? <p className="order-result__hint">
            Đơn hàng đã được lưu và có thể xem lại tại{' '}
            <Link to="/orders" state={{ fromMenu: menuHref }}>Lịch sử mua hàng</Link>.
          </p> : <p className="order-result__hint">Đơn khách đã lưu trong trình duyệt. Hãy đăng nhập trước khi đặt đơn tiếp theo để theo dõi lịch sử và đánh giá món.</p>}
        </div>
      </div>
    </div>
  )
}

// ─── CheckoutPage ─────────────────────────────────────────────────────────────

function CheckoutPage() {
  const userId = useAppSelector(selectCurrentUserId)
  const [searchParams] = useSearchParams()
  const orderId = searchParams.get('orderId')
  usePageTitle(orderId === null ? 'Thanh toán' : 'Kết quả đơn hàng')
  if (orderId !== null) return <CheckoutConfirmation key={`${userId ?? 'guest'}:${orderId}`} orderId={orderId} />
  return <AccountCheckout key={userId ?? 'guest'} />
}

/** The URL identifies the receipt; the existing order sources supply its data. */
function CheckoutConfirmation({ orderId }: { orderId: string }) {
  const auth = useAppSelector(selectAuth)
  const dispatch = useAppDispatch()
  const menuHref = useOutletContext<string>()
  const userId = auth.status === 'authenticated' ? auth.user?.id ?? null : null
  const { orders, loading, apiError, refresh } = useOrders(userId)
  const pendingPayment = useAppSelector((state) => state.onlinePayment.draft)
  const cartSaved = useAppSelector((state) => state.cartPersistence.saved)
  const order = orders.find((candidate) => candidate.orderId === orderId && candidate.userId === userId)
  useEffect(() => {
    if (order?.paymentMethod === 'online' && order.paymentStatus === 'paid' &&
        pendingPayment?.order.orderId === order.orderId && cartSaved) dispatch(replaceOnlinePayment(null))
  }, [order, pendingPayment, cartSaved, dispatch])
  const { slots } = usePickupSlots()
  const loginHref = buildLoginHref(`/checkout?${new URLSearchParams({ orderId })}`)

  if (auth.status === 'idle' || auth.status === 'loading') {
    return <section className="page-note"><p role="status">Đang kiểm tra phiên đăng nhập…</p></section>
  }
  if (!auth.user && auth.tokens) {
    return <section className="page-note">
      <h1>Chưa thể xác nhận tài khoản</h1>
      <p role="alert">{auth.error?.message ?? 'Vui lòng đăng nhập lại để xem kết quả đơn hàng.'}</p>
      <button className="site-button" type="button" onClick={() => void dispatch(restoreSession())}>Thử lại</button>{' '}
      <Link to={loginHref} state={{ fromMenu: menuHref }}>Đăng nhập lại</Link>
    </section>
  }
  if (userId === null) return <Navigate to={loginHref} replace state={{ fromMenu: menuHref }} />
  if (loading) return <section className="page-note"><p role="status">Đang tải kết quả đơn hàng…</p></section>

  if (!order) return <section className="page-note">
    <h1>{apiError ? 'Chưa tải được kết quả đơn hàng' : 'Không tìm thấy đơn hàng'}</h1>
    <p role={apiError ? 'alert' : undefined}>{apiError ?? 'Mã đơn không tồn tại hoặc không thuộc tài khoản đang đăng nhập.'}</p>
    {apiError && <button className="site-button" type="button" onClick={refresh}>Thử lại</button>}{' '}
    <Link className="site-button" to="/orders" state={{ fromMenu: menuHref }}>Xem lịch sử mua hàng</Link>{' '}
    <Link className="site-button" to="/checkout" state={{ fromMenu: menuHref }}>Quay lại thanh toán</Link>
  </section>
  // Do not show a stale success screen after an order has ended.
  if (order.status !== 'placed') return <Navigate to={`/orders/${encodeURIComponent(order.orderId)}`} replace state={{ fromMenu: menuHref }} />

  return <>
    <OrderResult order={order} menuHref={menuHref} pickupSlotLabel={formatSlotRange(slots, order.pickupSlotId) ?? undefined} />
    {apiError && <p role="status">{apiError}</p>}
  </>
}

function AccountCheckout() {
  const navigate = useNavigate()
  const { toast, notify, dismiss } = useActionToast()
  const paymentDraft = useAppSelector(state => state.onlinePayment.draft)
  const [mode, setMode] = useState<'pickup' | 'delivery'>(paymentDraft?.order.fulfillmentType ?? 'pickup')
  const [online, setOnline] = useState(!!paymentDraft)
  const dispatch = useAppDispatch()
  const menuHref = useOutletContext<string>()
  const { lines, total, discount, grandTotal, voucherCode, voucherError, appliedVoucher, canCheckout } = useAppSelector(selectCartSummary)
  const { status: catalogStatus } = useAppSelector(selectCatalog)
  const { state: revalidationState, revalidate } = useRevalidator()
  const currentUser = useAppSelector(selectCurrentUser)
  const currentUserId = useAppSelector(selectCurrentUserId)
  const reputation = useReputation(currentUserId)
  const reputationReady = !reputation.loading && !reputation.error
  useSyncExternalStore(
  subscribeReputation,
  () =>
    currentUserId === null
      ? ''
      : JSON.stringify(getPendingVoucherGrants(currentUserId)),
  () => '',
)
  const auth = useAppSelector(selectAuth)
  const saved = useAppSelector(state => state.cartPersistence.saved)

  const [info, setInfo] = useState<CustomerInfo>(paymentDraft?.info ?? EMPTY_INFO)
  const [touched, setTouched] = useState<Partial<Record<keyof CustomerInfo, boolean>>>({})
  const [invalidAttempts, setInvalidAttempts] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const hasConfirmed = useRef(false)
  const mounted = useRef(false)
  const editedFields = useRef(new Set<keyof CustomerInfo>(paymentDraft ? ['customerName', 'phone', 'address', 'note'] : []))

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (auth.user && auth.profileStatus === 'idle') void dispatch(fetchUserProfile())
  }, [auth.user, auth.profileStatus, dispatch])

  // Chỉ điền từ tài khoản vào trường chưa được người dùng chỉnh sửa.
  useEffect(() => {
    if (!currentUser) return
    const contact = getAccountContact(currentUser)
    setInfo((previous) => ({
      ...previous,
      customerName: editedFields.current.has('customerName') ? previous.customerName : `${currentUser.firstName} ${currentUser.lastName}`.trim(),
      phone: editedFields.current.has('phone') ? previous.phone : contact.phone,
      address: editedFields.current.has('address') ? previous.address : contact.address,
    }))
  }, [currentUser])

  useEffect(() => {
    if (invalidAttempts) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [invalidAttempts])

  const orderItems = useMemo<OrderDraftItem[]>(() => {
    return lines.flatMap((line) => {
      if (!line.product || line.lineTotal === null) return []
      return [{
        itemId: line.itemId ?? line.productId,
        productId: line.productId,
        productName: line.product.name,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        selectedOptions: line.selectedOptions.map((option) => ({
          id: option.id,
          name: option.name,
          additionalPrice: option.additionalPrice,
        })),
        lineTotal: line.lineTotal,
      }]
    })
  }, [lines])

  const pickupProducts = useMemo(() => lines.flatMap(line => line.product ? [line.product] : []), [lines])
  const schedule = usePickupSchedule(mode === 'pickup', orderItems, pickupProducts, paymentDraft?.order.pickupDate ? { date: paymentDraft.order.pickupDate, slotId: paymentDraft.order.pickupSlotId ?? '' } : undefined)
  const delivery = useDeliveryEstimate(mode === 'delivery')
  const submittingRef = useRef(false)
  const formErrors = validateForm(info, mode)

  const base = {
    userId: currentUserId,
    customer: {
      customerName: info.customerName.trim(),
      phone: info.phone.trim(),
      address: mode === 'pickup' ? '' : info.address.trim(),
      note: info.note.trim(),
    },
    items: orderItems,
    subtotal: total,
    discount,
    voucherCode: appliedVoucher?.code ?? null,
    total: grandTotal,
    paymentStatus: 'unpaid' as const,
    status: 'placed' as const,
  }

  const draft = mode === 'pickup'
    ? { ...base, fulfillmentType: 'pickup' as const, paymentMethod: 'pay_at_counter' as const, pickupDate: schedule.date, pickupSlotId: schedule.slotId, mealCount: schedule.mealCount ?? 0 }
    : { ...base, fulfillmentType: 'delivery' as const, paymentMethod: 'cod' as const }
  // Lần gửi trước có thể đã chiếm chỗ trên API dù client chưa nhận phản hồi.
  // Cho phép đối soát cùng mã; Service vẫn kiểm tra sức chứa nếu đơn chưa tồn tại.
  const pendingAttempt = findCheckoutAttempt(draft)
  const fulfillmentReady = (mode === 'pickup' ? schedule.mealCount !== null && (schedule.valid || (!online && !!pendingAttempt)) : delivery.ready || (!online && !!pendingAttempt))

  function visibleError(field: keyof CustomerInfo) {
    return invalidAttempts > 0 || touched[field] ? formErrors[field] : undefined
  }

  function invalidateUnsentPayment() {
    const pending = store.getState().onlinePayment.draft
    if (pending && !pending.submittedAt && !pending.reviewRequired) {
      dispatch(replaceOnlinePayment({ ...pending, reviewRequired: true }))
    }
  }

  function handleChange(field: keyof CustomerInfo, value: string) {
    invalidateUnsentPayment()
    editedFields.current.add(field)
    setInfo((prev) => ({ ...prev, [field]: value }))
  }

  function handleBlur(field: keyof CustomerInfo) {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  function reportError(message: string) {
    setSubmitError(message)
    notify({ title: 'Đặt hàng thất bại', description: message, error: true })
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!currentUser || currentUserId === null || !canCheckout || hasConfirmed.current || submittingRef.current || submitting || auth.status === 'idle' || auth.status === 'loading' || (auth.tokens && !auth.user)) return
    if (!fulfillmentReady || !reputationReady) return

    if (Object.keys(formErrors).length > 0) {
      setInvalidAttempts((attempts) => attempts + 1)
      notify({ title: "Thông tin chưa hợp lệ", description: "Vui lòng kiểm tra các trường bắt buộc.", error: true })
      return
    }

    // Guard reputation: kiểm tra ngay trước khi submit (layer cuối)
    if (currentUserId !== null) {
      if (isUserBanned(currentUserId)) {
        reportError('Tài khoản của bạn đang bị tạm khóa mua hàng. Quyền mua hàng sẽ khôi phục vào đầu tháng tiếp theo.')
        return
      }
      const rep = getReputation(currentUserId)
      const cartProductIds = lines.map((l) => l.productId)
      if (!isCartItemTypesValid(cartProductIds, rep.tier)) {
        reportError(`Hạng ${rep.tier === 'bronze' ? 'Đồng' : rep.tier === 'silver' ? 'Bạc' : 'Vàng'} chỉ được đặt tối đa ${rep.tier === 'bronze' ? 2 : rep.tier === 'silver' ? 4 : 6} loại món trong 1 đơn. Vui lòng quay lại giỏ hàng và bỏ bớt món.`)
        return
      }
    }

    // Kiểm tra lại quyền sử dụng LUCKY50 trước khi gửi đơn.
    if (voucherCode === 'LUCKY50') {
      const validation = validateVoucher(voucherCode, total, currentUserId)
      if (!validation.valid) {
        reportError(validation.error.message)
        return
      }
      if (appliedVoucher?.code !== 'LUCKY50') {
        reportError('Voucher đã thay đổi. Vui lòng áp dụng lại voucher.')
        return
      }
    }

    if (online) {
      if (paymentDraft?.submittedAt && !paymentDraft.reviewRequired) {
        navigate('/checkout/payment', { state: { fromMenu: menuHref } })
        return
      }
      if (voucherError) { reportError(voucherError); return }
      for (const line of lines) {
        const ids = line.selectedOptionIds ?? []
        const error = validateCartOptions(getCartOptionGroups(line.productId), ids)
        if (error || !Number.isSafeInteger(line.quantity) || line.quantity <= 0 || new Set(ids).size !== ids.length) {
          reportError(error || 'Số lượng hoặc tùy chọn món không hợp lệ.')
          return
        }
      }
      const currentState = store.getState()
      const cartKey = getPaymentCartKey(currentState.cart)
      const orderId = paymentDraft?.order.orderId ?? generateOrderId()
      const snapshot: ConfirmedOrder = { ...draft, orderId, createdAt: new Date().toISOString(), paymentReference: orderId, paymentMethod: 'online',
        items: buildPaymentItems(selectCartSummary(currentState)),
        ...(mode === 'delivery' ? { estimatedDelivery: null } : {}) }
      const unchanged = paymentDraft && !paymentDraft.reviewRequired && paymentDraft.cartKey === cartKey &&
        getOrderRequestKey(paymentDraft.order) === getOrderRequestKey(snapshot)
      const nextId = unchanged || !paymentDraft ? orderId : generateOrderId()
      dispatch(replaceOnlinePayment({
        order: { ...snapshot, orderId: nextId, paymentReference: nextId },
        info: { ...info }, cartKey,
      }))
      navigate('/checkout/payment', { state: { fromMenu: menuHref } })
      return
    }
    // Không bắt đầu một đơn offline khác nếu lần POST online cũ còn chưa được đối soát.
    if (paymentDraft?.submittedAt && !paymentDraft.reviewRequired) {
      reportError('Vui lòng đối soát lần thanh toán online trước khi tạo đơn mới.')
      return
    }
    if (paymentDraft) dispatch(replaceOnlinePayment(null))
    const attempt = getCheckoutAttempt(draft)

    submittingRef.current = true
    setSubmitting(true)
    setSubmitError(null)

    try {
      const checkedReputation = await refreshReputationFromOrders(currentUserId)
      if (selectCurrentUserId(store.getState()) !== currentUserId) throw new Error('Phiên đăng nhập đã thay đổi.')
      if (checkedReputation.banned || !isCartItemTypesValid(lines.map((line) => line.productId), checkedReputation.tier)) throw new Error('Tài khoản không còn đủ điều kiện đặt đơn. Vui lòng kiểm tra điểm uy tín và giỏ hàng.')
      if (draft.voucherCode) {
        const checkedVoucher = validateVoucher(draft.voucherCode, draft.subtotal, currentUserId)
        if (!checkedVoucher.valid) throw new Error(checkedVoucher.error.message)
      }
      const order = draft.fulfillmentType === 'pickup'
        ? await createPickupOrder({ ...draft, ...attempt })
        : await createDeliveryOrder({ ...draft, ...attempt })

      // Chỉ trừ lượt sau khi API xác nhận đơn thành công.
      if (order.voucherCode === 'LUCKY50' && order.discount > 0 && order.userId === currentUserId) {
        try {
          const consumed = consumeVoucherGrant(currentUserId, 'LUCKY50', undefined, order.orderId, order.createdAt)
          if (!consumed) console.warn('Không thể cập nhật lượt LUCKY50:', order.orderId)
        } catch (error) {
          console.warn('Không thể cập nhật lượt LUCKY50:', order.orderId, error)
        }
      }

      hasConfirmed.current = true
      try { addOrder(order) } catch (error) { console.warn('Order cache failed', error) }
      // Clear only the cart belonging to the account that placed the order.
      if (order.userId === currentUserId) {
        if (selectCurrentUserId(store.getState()) === currentUserId) {
          dispatch(clearCart())
        } else {
          saveCart({ items: [], voucherCode: null }, getBrowserStorage(), currentUserId)
        }
      }
      clearCheckoutAttempt(currentUserId, order.orderId)
      if (mounted.current && selectCurrentUserId(store.getState()) === currentUserId) {
        navigate(`/checkout?${new URLSearchParams({ orderId: order.orderId })}`, {
          replace: true, state: { fromMenu: menuHref },
        })
      }
    } catch (error) {
      reportError(error instanceof Error ? error.message : 'Không thể gửi đơn. Giỏ hàng vẫn được giữ.')
      if (mode === 'pickup') schedule.retry()
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  if (auth.status === 'idle' || auth.status === 'loading') {
    return <section className="page-note"><h1>Thanh toán</h1><p role="status">Đang kiểm tra phiên đăng nhập…</p></section>
  }
  if (auth.tokens && !auth.user) {
    return <section className="page-note">
      <h1>Chưa thể xác nhận tài khoản đặt hàng</h1>
      <p role="alert">{auth.error?.message ?? 'Vui lòng thử lại trước khi đặt hàng.'}</p>
      <button type="button" className="site-button" onClick={() => void dispatch(restoreSession())}>Thử lại</button>{' '}
      <Link to={buildLoginHref('/checkout')} state={{ fromMenu: menuHref }}>Đăng nhập lại</Link>
    </section>
  }

  if (!reputationReady) return <section className="page-note"><h1>Thanh toán</h1>{reputation.loading ? <p role="status">Đang xác nhận điểm uy tín và quyền đặt hàng…</p> : <div role="alert"><p>Chưa xác nhận được điểm uy tín. Vui lòng thử lại trước khi đặt hàng.</p><button className="site-button" type="button" onClick={reputation.retry}>Thử lại</button></div>}</section>

  // ── Catalog đang tải ───────────────────────────────────────────────────────
  if (catalogStatus === 'idle') {
    return (
      <div className="checkout-page">
        <div className="checkout-page__container checkout-page__status">
          <p role="status">Đang tải thông tin đơn hàng...</p>
        </div>
      </div>
    )
  }

  // ── Giỏ trống: kết quả đơn hàng luôn được ưu tiên ở trên ──
  if (lines.length === 0) {
    return (
      <div className="checkout-page empty-cart-page">
        <div className="checkout-page__container">
          <Breadcrumb items={[{ label: 'Giỏ hàng', to: '/cart' }, { label: 'Thanh toán' }]} />
          <h1 className="checkout-page__title">Thanh toán</h1>
          <p className="checkout-page__subtitle">Chọn hình thức nhận món và điền thông tin đặt hàng.</p>
          <CartEmptyState variant="checkout" menuHref={menuHref} />
          {paymentDraft?.submittedAt && !paymentDraft.reviewRequired && <p><Link to="/checkout/payment" state={{ fromMenu: menuHref }}>Đối soát lượt thanh toán online chưa xác nhận</Link></p>}
          {!saved && <p className="empty-cart-storage-error" role="alert">Chưa lưu được giỏ hàng. Dữ liệu có thể mất khi tải lại.</p>}
        </div>
        <ActionToast message={toast} onClose={dismiss} />
      </div>
    )
  }

  // ── Lỗi catalog hoặc có món không khả dụng ─────────────────────────────────
  if (catalogStatus === 'error' || !canCheckout) {
    return (
      <div className="checkout-page">
        <div className="checkout-page__container">
          <h1 className="checkout-page__title">Thanh toán</h1>
          <p className="checkout-page__error-text" role="alert">
            {catalogStatus === 'error'
              ? 'Không thể tải danh sách sản phẩm.'
              : 'Hãy xóa món không khả dụng khỏi giỏ trước khi xác nhận đơn.'}
          </p>
          {catalogStatus === 'error' && (
            <button
              type="button"
              className="checkout-page__button checkout-page__button--primary"
              style={{ marginRight: 12 }}
              disabled={revalidationState === 'loading'}
              onClick={() => void revalidate()}
            >
              Thử lại
            </button>
          )}
          <Link
            to="/cart"
            state={{ fromMenu: menuHref }}
            className="checkout-page__button checkout-page__button--outline"
          >
            Quay về giỏ hàng
          </Link>
        </div>
      </div>
    )
  }

  // ── Form checkout ──────────────────────────────────────────────────────────
  return (
    <div className="checkout-page">
      <div className="checkout-page__container">
        <Breadcrumb items={[{ label: 'Giỏ hàng', to: '/cart' }, { label: 'Thanh toán' }]} />

        <h1 className="checkout-page__title">Thanh toán</h1>
        <p className="checkout-page__subtitle">Chọn hình thức nhận món và điền thông tin đặt hàng.</p>
        {!currentUser && <p className="checkout-login-banner">
          <Link to={buildLoginHref('/checkout')} state={{ fromMenu: menuHref }}>Đăng nhập</Link>{' '}
          để lưu đơn vào lịch sử tài khoản và đánh giá món sau khi nhận hàng. Bạn cần đăng nhập trước khi xác nhận đơn hàng.
        </p>}

        <div className="checkout-page__layout">
          {/* Cột trái: form */}
          <div>
            <form ref={formRef} id="checkout-form" onSubmit={handleSubmit} noValidate aria-label="Biểu mẫu thanh toán">
              <div className="checkout-form-card">
                <fieldset className="checkout-fields-lock" disabled={submitting}>

                <fieldset className="checkout-fulfillment" disabled={submitting}>
                  <legend className="checkout-form-card__section-title">1. Hình thức nhận món</legend>
                  <div className="checkout-fulfillment__options">
                    <label><input type="radio" name="fulfillment" checked={mode === 'pickup'} onChange={() => { invalidateUnsentPayment(); setMode('pickup'); setOnline(false) }} /> <span className="checkout-method-icon" aria-hidden="true"><i className="bi bi-shop" /></span><span><strong>Nhận tại quầy</strong><small>Click & Collect</small></span></label>
                    <label><input type="radio" name="fulfillment" checked={mode === 'delivery'} onChange={() => { invalidateUnsentPayment(); setMode('delivery'); setOnline(false) }} /> <span className="checkout-method-icon" aria-hidden="true"><i className="bi bi-truck" /></span><span><strong>Giao tận nơi</strong><small>Delivery</small></span></label>
                  </div>
                </fieldset>
                <h2 className="checkout-form-card__section-title">2. Thông tin người nhận</h2>
                <div className="checkout-form-card__divider" />
                {mode === 'pickup' ? <PickupForm {...{ info, visibleError, handleChange, handleBlur }} schedule={{ ...schedule, setDate: value => { invalidateUnsentPayment(); schedule.setDate(value) }, setSlotId: value => { invalidateUnsentPayment(); schedule.setSlotId(value) } }} /> : <DeliveryForm {...{ info, visibleError, handleChange, handleBlur }} />}
                {mode === 'delivery' && <section className="checkout-delivery-estimate" aria-label="Thời gian giao hàng">
                  <strong>3. Thời gian giao hàng dự kiến</strong>
                  {delivery.loading ? <p role="status">Đang tải thời gian giao hàng…</p> : delivery.error ? <><p role="alert">{delivery.error}</p><button type="button" onClick={delivery.retry}>Thử lại</button></> : <p>{delivery.settings?.minMinutes == null ? 'Chưa có thời gian dự kiến' : delivery.settings.minMinutes + '–' + delivery.settings.maxMinutes + ' phút'}</p>}
                </section>}

                <h2 className="checkout-form-card__section-title" style={{ marginTop: 8 }}>
                  4. Phương thức thanh toán
                </h2>
                <div className="checkout-form-card__divider" />

                <label className="checkout-form-card__cod-card checkout-payment-option">
                  <input type="radio" name="payment" checked={!online} onChange={() => { invalidateUnsentPayment(); setOnline(false) }} />
                  <span className="checkout-form-card__cod-card-icon" aria-hidden="true"><svg width="26" height="20" viewBox="0 0 48 32" fill="none" focusable="false"><path d="M2.5 6C10 1 17 1 24 5C31 9 38 9 45.5 5V26C38 30 31 30 24 26C17 22 10 22 2.5 27Z" fill="currentColor" fillOpacity=".2" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" /><path d="M3 6C7 4 10 3 13 3C13 8 9 11 3 11ZM45 5V12C41 13 38 10 37 8C40 7 43 6 45 5ZM3 20C8 18 12 19 14 23C10 24 6 25 3 27ZM45 20V26C40 28 36 29 34 28C34 23 40 21 45 20Z" fill="currentColor" /><ellipse cx="24" cy="15.5" rx="8.2" ry="11" fill="currentColor" /><path d="M27.5 10.5C26.5 9.3 25.3 9 24 9C22 9 20.5 10.2 20.5 12C20.5 14.2 22.4 14.8 24.3 15.5C26.3 16.2 27.6 17.1 27.6 19C27.6 21 25.8 22.2 23.7 22.2C22 22.2 20.5 21.6 19.8 20.3M24 7V24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
                  <span>
                    <span className="checkout-form-card__cod-card-label">{mode === 'pickup' ? 'Thanh toán tại quầy' : 'Thanh toán khi nhận hàng (COD)'}</span>
                    <span className="checkout-form-card__cod-card-sublabel">Không thu tiền thật</span>
                  </span>
                </label>
                <label className="checkout-form-card__cod-card checkout-payment-option">
                  <input type="radio" name="payment" checked={online} onChange={() => setOnline(true)} />
                  <span className="checkout-form-card__cod-card-icon" aria-hidden="true"><i className="fa-solid fa-qrcode" /></span>
                  <span><strong>Thanh toán online</strong><small className="checkout-form-card__cod-card-sublabel">Quét mã QR · Mô phỏng</small></span>
                </label>
                {paymentDraft?.submittedAt && !paymentDraft.reviewRequired && <p role="status">
                  Có lượt thanh toán chưa xác định kết quả. <Link to="/checkout/payment" state={{ fromMenu: menuHref }}>Đối soát thanh toán</Link> trước khi đặt đơn mới.
                </p>}
                </fieldset>
              </div>
            </form>

            {submitError && (
              <div className="checkout-page__submit-error" role="alert">
                <strong>Đặt hàng thất bại.</strong>
                <p>{submitError}</p>
              </div>
            )}

            <Link
              to="/cart"
              state={{ fromMenu: menuHref }}
              className="checkout-page__back"
            >
              ← Quay về giỏ hàng
            </Link>

            <p className="checkout-page__hint">
              Các trường * là bắt buộc. Giỏ trống hoặc có món không khả dụng sẽ không thể xác nhận đơn.
            </p>
          </div>

          {/* Cột phải: tóm tắt đơn */}
          <OrderSummary
            items={orderItems}
            images={Object.fromEntries(lines.map(line => [line.productId, line.product?.image ?? '']))}
            total={total}
            discount={discount}
            grandTotal={grandTotal}
            appliedVoucher={appliedVoucher}
            voucherError={voucherError}
            canCheckout={canCheckout && !!currentUser && currentUserId !== null && fulfillmentReady && reputationReady}
            submitting={submitting}
            online={online}
            onIncrease={(id) => dispatch(increaseQuantity(id))}
            onDecrease={(id) => dispatch(decreaseQuantity(id))}
            onRemove={(id) => {
              const line = lines.find(item => item.itemId === id)
              if (!line) return
              dispatch(removeFromCart(id))
              const persisted = store.getState().cartPersistence.saved
              notify({ title: 'Đã xóa món khỏi giỏ', description: persisted ? `${line.product?.name ?? 'Món ăn'} đã được xóa.` : 'Đã cập nhật giỏ nhưng chưa lưu được dữ liệu.', error: !persisted })
            }}
            onApplyVoucher={(code) => { dispatch(applyVoucher(code)); const result = selectCartSummary(store.getState()); notify(result.appliedVoucher ? { title: "Áp dụng voucher thành công", description: `Giảm ${formatPrice(result.discount)}` } : { title: "Voucher không hợp lệ", description: result.voucherError ?? "Vui lòng kiểm tra mã.", error: true }) }}
            onRemoveVoucher={() => { dispatch(removeVoucher()); notify({ title: "Đã bỏ voucher", description: "Tổng đơn hàng đã được cập nhật." }) }}
          />
        </div>
      </div>
      <ActionToast message={toast} onClose={dismiss} />
    </div>
  )
}

export default CheckoutPage
