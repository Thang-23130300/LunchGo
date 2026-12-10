import { configureStore } from '@reduxjs/toolkit'
import catalogReducer from '@/features/catalog/catalogSlice'
import cartReducer from '@/features/cart/cartSlice'
import authReducer, { createInitialAuthState } from '@/features/auth/authSlice'
import { loadAuthTokens, saveAuthTokens } from '@/features/auth/authStorage'
import { loadCart, saveCart } from '@/features/cart/cartStorage'
import { getBrowserStorage } from '@/utils/safeStorage'
import type { KeyValueStorage } from '@/utils/safeStorage'
import { seedDemoDataForUser } from '@/features/demo/seedDemoData'
import { seedSampleOrders } from '@/data/sampleOrders'
import { seedSampleReputation } from '@/data/sampleReputation'

export function createAppStore(storage: KeyValueStorage | undefined = getBrowserStorage()) {
  const appStore = configureStore({
    reducer: { cart: cartReducer, catalog: catalogReducer, auth: authReducer },
    preloadedState: { cart: loadCart(storage), auth: createInitialAuthState(loadAuthTokens(storage)) },
    devTools: import.meta.env.DEV,
  })

  let previousCart = appStore.getState().cart
  let previousAuthTokens = appStore.getState().auth.tokens
  let seededUserId: number | null = null
  saveCart(previousCart, storage)
  saveAuthTokens(previousAuthTokens, storage)
  appStore.subscribe(() => {
    const currentCart = appStore.getState().cart
    if (currentCart !== previousCart) {
      saveCart(currentCart, storage)
      previousCart = currentCart
    }
    const currentAuthTokens = appStore.getState().auth.tokens
    if (currentAuthTokens !== previousAuthTokens) {
      saveAuthTokens(currentAuthTokens, storage)
      previousAuthTokens = currentAuthTokens
    }
    const auth = appStore.getState().auth
    if (auth.status !== 'authenticated' || !auth.user) seededUserId = null
    else if (seededUserId !== auth.user.id) {
      const ownDataReady = seedDemoDataForUser(auth.user, storage)
      const teammateDataReady = seedSampleOrders(auth.user.id, storage, auth.user)
      const reputationReady = seedSampleReputation(auth.user.id, storage)
      if (ownDataReady && teammateDataReady && reputationReady) seededUserId = auth.user.id
    }
  })

  return appStore
}

export const store = createAppStore()

export type AppStore = ReturnType<typeof createAppStore>
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
