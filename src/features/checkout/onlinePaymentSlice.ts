import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Order } from '@/models/order'
import type { CartState } from '@/features/cart/cartSlice'
import type { CustomerInfo } from './orderTypes'
import { isValidOrder } from '@/features/orders/orderValidation'
import { readJson, writeJson, type KeyValueStorage } from '@/utils/safeStorage'

export interface OnlinePaymentDraft {
  order: Order
  info: CustomerInfo
  cartKey: string
  /** Chỉ ghi khi bắt đầu gửi POST. Dùng lại khi đối soát/retry. */
  submittedAt?: string
  /** Nếu đã đối soát không có đơn nhưng dữ liệu đổi, cần tạo snapshot mới. */
  reviewRequired?: boolean
}

export function getPaymentCartKey(cart: CartState): string {
  return JSON.stringify({
    items: cart.items.map(item => [item.itemId ?? item.productId, item.productId, item.quantity, [...(item.selectedOptionIds ?? [])].sort()]),
    voucherCode: cart.voucherCode,
  })
}

export function confirmedPaymentOrder(draft: OnlinePaymentDraft, paidAt: string): Order {
  return { ...draft.order, createdAt: paidAt, paidAt, paymentStatus: 'paid' }
}

const key = (userId: number) => `lunchgo:v1:online-payment:${userId}`

export function loadOnlinePayment(userId: number, storage: KeyValueStorage | undefined): OnlinePaymentDraft | null {
  const raw = readJson(key(userId), storage)
  if (typeof raw !== 'object' || raw === null) return null
  const draft = raw as OnlinePaymentDraft
  if (!draft.order || draft.order.userId !== userId || draft.order.paymentMethod !== 'online' ||
      draft.order.paymentStatus !== 'unpaid' || draft.order.status !== 'placed' || draft.order.paidAt !== undefined ||
      draft.order.paymentReference !== draft.order.orderId || typeof draft.cartKey !== 'string' ||
      !draft.info || !['customerName', 'phone', 'address', 'note'].every(field => typeof draft.info[field as keyof CustomerInfo] === 'string') ||
      (draft.submittedAt !== undefined && !Number.isFinite(Date.parse(draft.submittedAt))) ||
      !isValidOrder(confirmedPaymentOrder(draft, draft.submittedAt ?? draft.order.createdAt))) return null
  return draft
}

export function saveOnlinePayment(userId: number, draft: OnlinePaymentDraft | null, storage: KeyValueStorage | undefined): boolean {
  return writeJson(key(userId), draft, storage)
}

const slice = createSlice({
  name: 'onlinePayment',
  initialState: { draft: null as OnlinePaymentDraft | null },
  reducers: {
    replaceOnlinePayment(state, action: PayloadAction<OnlinePaymentDraft | null>) {
      state.draft = action.payload
    },
  },
})

export const { replaceOnlinePayment } = slice.actions
export default slice.reducer
