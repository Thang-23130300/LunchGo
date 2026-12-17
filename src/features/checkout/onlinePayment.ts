import { createOrder, getJson, getOrderByOrderId, getProducts, getPickupCapacity, getDeliverySettings } from '@/api'
import { store } from '@/app/store'
import { selectCartSummary } from '@/features/cart/cartSummary'
import { validateCartOptions } from '@/features/cart/cartOptions'
import { getCustomizationProductId } from '@/data/customizationProductMap'
import { selectCurrentUserId, selectIsAuthenticated } from '@/features/auth/authSlice'
import { isUserBanned, getReputation, consumeVoucherGrant } from '@/features/reputation/reputationStorage'
import { isCartItemTypesValid } from '@/features/reputation/reputationRules'
import { refreshReputationFromOrders } from '@/features/reputation/reputationSync'
import { clearCart } from '@/features/cart/cartSlice'
import { catalogLoaded } from '@/features/catalog/catalogSlice'
import { cacheApiOrder } from '@/features/orders/orderStorage'
import { getOrderRequestKey, isValidOrder } from '@/features/orders/orderValidation'
import { getProductPricing } from '@/utils/productPricing'
import { calculateMealCount, PickupError } from '@/features/pickup'
import type { Order, OrderItem, OptionGroup, CustomizationOption } from '@/models'
import { validateForm } from './checkoutValidation'
import { getBrowserStorage } from '@/utils/safeStorage'
import { confirmedPaymentOrder, getPaymentCartKey, replaceOnlinePayment, saveOnlinePayment, type OnlinePaymentDraft } from './onlinePaymentSlice'

export function buildPaymentItems(summary: ReturnType<typeof selectCartSummary>): OrderItem[] {
  return summary.lines.flatMap(line => {
    if (!line.product || line.lineTotal === null) return []
    const pricing = getProductPricing(line.product)
    return [{
      itemId: line.itemId ?? line.productId,
      productId: line.productId, productName: line.product.name,
      quantity: line.quantity, unitPrice: line.unitPrice, lineTotal: line.lineTotal,
      basePrice: pricing.basePrice, newDiscountAmount: pricing.discountAmount,
      selectedOptions: line.selectedOptions.map(({ id, name, additionalPrice }) => ({ id, name, additionalPrice })),
    }]
  })
}

export class PaymentReviewError extends Error {
  constructor(message: string) { super(message); this.name = 'PaymentReviewError' }
}

function assertOwner(draft: OnlinePaymentDraft) {
  const state = store.getState()
  if (!selectIsAuthenticated(state) || selectCurrentUserId(state) !== draft.order.userId ||
      state.onlinePayment.draft?.order.orderId !== draft.order.orderId) {
    throw new Error('Phiên thanh toán đã thay đổi. Vui lòng đăng nhập đúng tài khoản.')
  }
  return state
}

function matchingOrder(order: Order, draft: OnlinePaymentDraft) {
  return isValidOrder(order) && !order.demoSeed && order.orderId === draft.order.orderId &&
    order.paymentStatus === 'paid' && order.paidAt === draft.submittedAt &&
    getOrderRequestKey(order) === getOrderRequestKey(draft.order)
}

async function recheck(draft: OnlinePaymentDraft) {
  assertOwner(draft)
  await refreshReputationFromOrders(draft.order.userId!)
  assertOwner(draft)
  const [products, groups, options] = await Promise.all([
    getProducts(), getJson<OptionGroup[]>('optionGroups'), getJson<CustomizationOption[]>('options'),
  ])
  const state = assertOwner(draft)
  const summary = selectCartSummary({ ...state, catalog: { ...state.catalog, products, status: 'ready' } })
  // Update Checkout's catalog on return, even if a price became stale.
  store.dispatch(catalogLoaded(products))
  const reject = (message: string): never => { throw new PaymentReviewError(message + ' Vui lòng quay lại thanh toán và kiểm tra lại.') }
  const mode = draft.order.fulfillmentType
  if (!mode || Object.keys(validateForm(draft.info, mode)).length ||
      draft.order.customer.customerName !== draft.info.customerName.trim() ||
      draft.order.customer.phone !== draft.info.phone.trim() ||
      draft.order.customer.address !== (mode === 'pickup' ? '' : draft.info.address.trim()) ||
      (draft.order.customer.note ?? '') !== draft.info.note.trim()) reject('Thông tin người nhận không hợp lệ.')
  if (getPaymentCartKey(state.cart) !== draft.cartKey || !summary.canCheckout ||
      summary.total !== draft.order.subtotal || summary.discount !== draft.order.discount ||
      summary.grandTotal !== draft.order.total || (summary.appliedVoucher?.code ?? null) !== draft.order.voucherCode ||
      summary.voucherError || getOrderRequestKey({ ...draft.order, items: buildPaymentItems(summary) }) !== getOrderRequestKey(draft.order)) {
    reject('Giỏ hàng, giá món hoặc voucher đã thay đổi.')
  }
  for (const line of summary.lines) {
    const ids = line.selectedOptionIds ?? []
    const liveGroups = groups.filter(group => group.productId === getCustomizationProductId(line.productId))
      .map(group => ({ ...group, choices: options.filter(option => option.groupId === group.id && option.isActive) }))
    if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0 || new Set(ids).size !== ids.length ||
        validateCartOptions(liveGroups, ids) ||
        ids.some(id => {
          const live = options.find(option => option.id === id && option.isActive)
          const saved = line.selectedOptions.find(option => option.id === id)
          return !live || !saved || live.additionalPrice !== saved.additionalPrice || live.name !== saved.name
        })) reject('Tùy chọn món không còn hợp lệ.')
  }
  const userId = draft.order.userId
  if (userId === null || isUserBanned(userId) || !isCartItemTypesValid(summary.lines.map(line => line.productId), getReputation(userId).tier)) {
    reject('Tài khoản không còn đủ điều kiện đặt đơn.')
  }
  if (draft.order.fulfillmentType === 'pickup') {
    const { pickupDate, pickupSlotId, mealCount } = draft.order
    if (!pickupDate || !pickupSlotId || mealCount === undefined || mealCount !== calculateMealCount(draft.order.items, products)) throw new PaymentReviewError('Lịch nhận món đã thay đổi. Vui lòng quay lại thanh toán.')
    const capacity = await getPickupCapacity(pickupDate, pickupSlotId, mealCount)
    if (!capacity.isAvailable) reject('Khung giờ nhận món không còn đủ chỗ.')
  } else {
    await getDeliverySettings()
  }
  const latest = assertOwner(draft)
  if (getPaymentCartKey(latest.cart) !== draft.cartKey) reject('Giỏ hàng đã thay đổi.')
}

const inFlight = new Set<string>()

/** Chỉ chạy từ nút xác nhận. Không POST khi mount, refresh hoặc browser back. */
export async function confirmOnlinePayment(original: OnlinePaymentDraft): Promise<Order> {
  const id = original.order.orderId
  if (inFlight.has(id)) throw new Error('Đơn hàng đang được xác nhận. Vui lòng chờ.')
  inFlight.add(id)
  let draft = original
  try {
    assertOwner(draft)
    // Lookup trước tất cả các kiểm tra có thể thay đổi sau khi POST thành công.
    const existing = await getOrderByOrderId(id)
    assertOwner(draft)
    let order: Order
    if (existing) {
      if (!matchingOrder(existing, draft)) throw new Error('Mã đơn không khớp. Vui lòng kiểm tra lịch sử đơn hàng.')
      order = existing
    } else {
      if (draft.reviewRequired) throw new PaymentReviewError('Thông tin đã thay đổi. Vui lòng quay lại thanh toán.')
      await recheck(draft)
      draft = { ...draft, submittedAt: draft.submittedAt ?? new Date().toISOString() }
      store.dispatch(replaceOnlinePayment(draft))
      // Mã đối soát phải lưu được trước POST để reload không mất khả năng retry.
      if (!saveOnlinePayment(draft.order.userId!, draft, getBrowserStorage())) {
        throw new Error('Không thể lưu phiên đối soát. Vui lòng bật lưu trữ trình duyệt và thử lại; chưa gửi đơn.')
      }
      order = await createOrder(confirmedPaymentOrder(draft, draft.submittedAt!))
      if (!matchingOrder(order, draft)) throw new Error('Chưa đối soát được kết quả từ máy chủ. Vui lòng thử lại.')
    }
    const userId = order.userId!
    // API đã xác nhận; lỗi cache không được dẫn đến POST lần hai.
    try { cacheApiOrder(order) } catch (error) { console.warn('Order cache failed', error) }
    if (order.voucherCode === 'LUCKY50' && order.discount > 0) {
      try { consumeVoucherGrant(userId, 'LUCKY50', undefined, order.orderId, order.createdAt) }
      catch (error) { console.warn('Voucher cache failed', error) }
    }
    const state = store.getState()
    if (selectCurrentUserId(state) === userId && state.onlinePayment.draft?.order.orderId === id) {
      // Không xóa giỏ mới nếu người dùng đã sửa giỏ trong lúc chờ API.
      if (getPaymentCartKey(state.cart) === draft.cartKey) {
        store.dispatch(clearCart())
      }
      // The receipt clears this draft after navigation. Clearing it here
      // unmounts PaymentView before it can navigate to the saved order.
    }
    return order
  } catch (error) {
    // Lỗi kiểm tra xác định chưa POST, hoặc API từ chối slot trước POST.
    if (error instanceof PaymentReviewError || (error instanceof PickupError && ['SLOT_FULL', 'INVALID_SLOT', 'INVALID_ORDER', 'INVALID_DATE', 'UNKNOWN_PRODUCT'].includes(error.code))) {
      const state = store.getState()
      if (selectCurrentUserId(state) === draft.order.userId && state.onlinePayment.draft?.order.orderId === id) {
        store.dispatch(replaceOnlinePayment({ ...draft, submittedAt: undefined, reviewRequired: true }))
      }
      throw new PaymentReviewError(error.message)
    }
    throw error
  } finally { inFlight.delete(id) }
}
