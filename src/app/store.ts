
import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import catalogReducer from '@/features/catalog/catalogSlice'
import cartReducer, {
  replaceCart,
} from '@/features/cart/cartSlice'
import authReducer, {
  createInitialAuthState,
  selectCurrentUserId,
} from '@/features/auth/authSlice'
import {
  loadAuthTokens,
  saveAuthTokens,
} from '@/features/auth/authStorage'
import {
  loadCart,
  saveCart,
} from '@/features/cart/cartStorage'
import { getBrowserStorage } from '@/utils/safeStorage'
import type { KeyValueStorage } from '@/utils/safeStorage'
import { seedDemoDataForUser } from '@/features/demo/seedDemoData'
import { seedSampleOrders } from '@/data/sampleOrders'
import { seedSampleReputation } from '@/data/sampleReputation'

const persistence = createSlice({
  name: "cartPersistence",
  initialState: { saved: false },
  reducers: { setSaved(state, action: PayloadAction<boolean>) { state.saved = action.payload } },
})

export function createAppStore(
  storage: KeyValueStorage | undefined = getBrowserStorage(),
) {
  const appStore = configureStore({
    reducer: {
      cart: cartReducer,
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
      appStore.dispatch(persistence.actions.setSaved(saveCart(appStore.getState().cart, storage, currentUserId)))

      return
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
      }
    }
  })

  return appStore
}

export const store = createAppStore()

export type AppStore = ReturnType<typeof createAppStore>
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
