
import { configureStore, createSlice, type Middleware, type PayloadAction } from '@reduxjs/toolkit'
import onlinePaymentReducer, { loadOnlinePayment, replaceOnlinePayment, saveOnlinePayment } from '@/features/checkout/onlinePaymentSlice'
import catalogReducer from '@/features/catalog/catalogSlice'
import cartReducer, {
  replaceCart,
  type CartState,
} from '@/features/cart/cartSlice'
import authReducer, {
  createInitialAuthState,
  selectCurrentUserId,
  login,
  selectCartReady,
  type AuthState,
} from '@/features/auth/authSlice'
import {
  loadAuthTokens,
  saveAuthTokens,
} from '@/features/auth/authStorage'
import {
  loadCart,
  saveCart,
  mergeGuestCart,
} from '@/features/cart/cartStorage'
import { getBrowserStorage } from '@/utils/safeStorage'
import type { KeyValueStorage } from '@/utils/safeStorage'
import { seedDemoDataForUser } from '@/features/demo/seedDemoData'
import { seedSampleOrders } from '@/data/sampleOrders'
import { seedSampleReputation } from '@/data/sampleReputation'
import { grantWelcomeVoucher } from '@/features/reputation/reputationStorage'

const persistence = createSlice({
  name: "cartPersistence",
  initialState: { saved: false },
  reducers: { setSaved(state, action: PayloadAction<boolean>) { state.saved = action.payload } },
})

export function createAppStore(
  storage: KeyValueStorage | undefined = getBrowserStorage(),
) {
  const cartSession: Middleware<{}, { auth: AuthState; cart: CartState }> = (api) => (next) => (action) => {
    const before = api.getState()
    if (typeof action === 'object' && action !== null && 'type' in action &&
        typeof action.type === 'string' && action.type.startsWith('cart/') &&
        !replaceCart.match(action) && !selectCartReady(before)) return action

    const transferGuest = login.fulfilled.match(action) &&
      before.auth.currentRequestId === action.meta.requestId && before.auth.user === null
    const result = next(action)
    if (transferGuest && login.fulfilled.match(action)) {
      const after = api.getState()
      if (after.auth.status === 'authenticated' && after.auth.user?.id === action.payload.user.id &&
          before.cart.items.length > 0) {
        const merged = mergeGuestCart(after.cart, before.cart)
        api.dispatch(replaceCart(merged))
        // Keep the original guest cart until the account copy is durable.
        if (saveCart(merged, storage, after.auth.user.id)) {
          saveCart({ items: [], voucherCode: null }, storage, null)
        }
      }
    }
    return result
  }
  const appStore = configureStore({
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(cartSession),
    reducer: {
      cart: cartReducer,
      onlinePayment: onlinePaymentReducer,
      cartPersistence: persistence.reducer,
      catalog: catalogReducer,
      auth: authReducer,
    },

    preloadedState: {
      cart: loadCart(storage, null),
      auth: createInitialAuthState(
        loadAuthTokens(storage),
      ),
    },

    devTools: import.meta.env.DEV,
  })

  let previousCart = appStore.getState().cart
  let previousPayment = appStore.getState().onlinePayment.draft
  let previousAuthTokens = appStore.getState().auth.tokens

  // Chủ sở hữu giỏ hàng hiện tại.
  // null tương ứng với Guest.
  let previousUserId: number | null = null

  let seededUserId: number | null = null

  // Lưu giỏ hàng Guest khi khởi tạo.
  appStore.dispatch(persistence.actions.setSaved(saveCart(previousCart, storage, previousUserId)))
  saveAuthTokens(previousAuthTokens, storage)

  appStore.subscribe(() => {
    const state = appStore.getState()

    const currentUserId = selectCurrentUserId(state)
    const currentAuthTokens = state.auth.tokens

    // Đồng bộ token đăng nhập.
    if (currentAuthTokens !== previousAuthTokens) {
      previousAuthTokens = currentAuthTokens

      saveAuthTokens(currentAuthTokens, storage)
    }

    // Kiểm tra thay đổi tài khoản.
    if (currentUserId !== previousUserId) {
      // Lưu giỏ hàng của tài khoản cũ.
      saveCart(
        previousCart,
        storage,
        previousUserId,
      )

      // Nạp giỏ hàng của tài khoản mới.
      const nextCart = loadCart(
        storage,
        currentUserId,
      )

      // Cập nhật trước khi dispatch để tránh lặp.
      previousUserId = currentUserId
      previousCart = nextCart

      appStore.dispatch(replaceCart(nextCart))
      const nextPayment = currentUserId === null ? null : loadOnlinePayment(currentUserId, storage)
      previousPayment = nextPayment
      appStore.dispatch(replaceOnlinePayment(nextPayment))
      appStore.dispatch(persistence.actions.setSaved(saveCart(appStore.getState().cart, storage, currentUserId)))

      return
    }

    if (state.onlinePayment.draft !== previousPayment) {
      previousPayment = state.onlinePayment.draft
      if (currentUserId !== null) saveOnlinePayment(currentUserId, previousPayment, storage)
    }

    // Lưu giỏ hàng khi thêm, xóa hoặc sửa món.
    const currentCart = state.cart

    if (currentCart !== previousCart) {
      previousCart = currentCart

      appStore.dispatch(persistence.actions.setSaved(saveCart(currentCart, storage, currentUserId)))
    }

    // Giữ nguyên cơ chế khởi tạo dữ liệu demo.
    const auth = appStore.getState().auth

    if (auth.status !== 'authenticated' || !auth.user) {
      seededUserId = null
    } else if (seededUserId !== auth.user.id) {
      const ownDataReady = seedDemoDataForUser(
        auth.user,
        storage,
      )

      const teammateDataReady = seedSampleOrders(
        auth.user.id,
        storage,
        auth.user,
      )

      const reputationReady = seedSampleReputation(
        auth.user.id,
        storage,
      )

      if (
        ownDataReady &&
        teammateDataReady &&
        reputationReady
      ) {
        seededUserId = auth.user.id
        // Cấp 1 lượt LUCKY50 chào mừng cho user mới (idempotent – chỉ chạy đúng 1 lần)
        grantWelcomeVoucher(auth.user.id, storage)
      }
    }
  })

  return appStore
}

export const store = createAppStore()

export type AppStore = ReturnType<typeof createAppStore>
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
