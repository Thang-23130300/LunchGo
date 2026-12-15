
import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit'
import type { CartItem } from '@/models/cart'

import { getCartOptionGroups, validateCartOptions } from './cartOptions'

export type { CartItem } from '@/models/cart'

export type AddToCartPayload = {
  productId: string
  quantity?: number
  selectedOptionIds?: string[]
}

export type CartState = {
  items: CartItem[]
  voucherCode: string | null
  /** Protect a guest transfer from being added twice if clearing its storage fails. */
  mergedGuestItemIds?: string[]
}

const initialState: CartState = {
  items: [],
  voucherCode: null,
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,

  reducers: {
    // Thay thế giỏ hàng khi chuyển tài khoản.
    replaceCart(
      _state,
      action: PayloadAction<CartState>,
    ) {
      return action.payload
    },

    addToCart(
      state,
      action: PayloadAction<string | AddToCartPayload>
    ) {
      const payload = action.payload

      // Tương thích với cách thêm món cũ từ MenuPage.
      const productId =
        typeof payload === 'string'
          ? payload
          : payload.productId

      const quantity =
        typeof payload === 'string'
          ? 1
          : payload.quantity ?? 1

      const selectedOptionIds =
        typeof payload === 'string'
          ? []
          : [...(payload.selectedOptionIds ?? [])].sort()

      // Chỉ gộp khi cùng sản phẩm và cùng tùy chọn.
      const existingItem = state.items.find((item) => {
        const currentOptions = [
          ...(item.selectedOptionIds ?? [])
        ].sort()

        return (
          item.productId === productId &&
          JSON.stringify(currentOptions) ===
            JSON.stringify(selectedOptionIds)
        )
      })

      if (existingItem) {
        existingItem.quantity += quantity
      } else {
        state.items.push({
          itemId: nanoid(),
          productId,
          quantity,
          selectedOptionIds,
        })
      }
    },

    updateCartItemOptions(state, action: PayloadAction<{ itemId: string; selectedOptionIds: string[] }>) {
      const index = state.items.findIndex(item => (item.itemId ?? item.productId) === action.payload.itemId)
      if (index < 0) return
      const item = state.items[index]
      const ids = [...new Set(action.payload.selectedOptionIds)].sort()
      const groups = getCartOptionGroups(item.productId)
      if (validateCartOptions(groups, ids)) return
      const match = state.items.find((other, i) => i !== index && other.productId === item.productId && JSON.stringify([...(other.selectedOptionIds ?? [])].sort()) === JSON.stringify(ids))
      if (match) {
        match.quantity += item.quantity
        state.items.splice(index, 1)
      } else {
        item.selectedOptionIds = ids
      }
    },

    increaseQuantity(
      state,
      action: PayloadAction<string>
    ) {
      const item = state.items.find(
        (item) =>
          item.itemId === action.payload ||
          item.productId === action.payload
      )

      if (item) {
        item.quantity += 1
      }
    },

    decreaseQuantity(
      state,
      action: PayloadAction<string>
    ) {
      const item = state.items.find(
        (item) =>
          item.itemId === action.payload ||
          item.productId === action.payload
      )

      if (item && item.quantity > 1) {
        item.quantity -= 1
      }
    },

    removeFromCart(
      state,
      action: PayloadAction<string>
    ) {
      const index = state.items.findIndex(
        (item) =>
          item.itemId === action.payload ||
          item.productId === action.payload
      )

      if (index !== -1) {
        state.items.splice(index, 1)
      }
    },

    clearCart(state) {
      state.items = []
      state.voucherCode = null
    },

    applyVoucher(
      state,
      action: PayloadAction<string>
    ) {
      const code = action.payload.trim().toUpperCase()
      state.voucherCode = code || null
    },

    removeVoucher(state) {
      state.voucherCode = null
    },
  },
})

export const {
  replaceCart,
  addToCart,
  updateCartItemOptions,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
  clearCart,
  applyVoucher,
  removeVoucher,
} = cartSlice.actions

export default cartSlice.reducer
