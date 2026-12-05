import { store } from './store'
import { restoreSession, selectCurrentUserId } from '@/features/auth/authSlice'
import { seedSampleOrders } from '@/data/sampleOrders'

let initialization: Promise<void> | undefined

export function initializeAuthSession(): Promise<void> {
  initialization ??= store.dispatch(restoreSession()).then(() => {
    const userId = selectCurrentUserId(store.getState())
    if (userId !== null) seedSampleOrders(userId)
  })
  return initialization
}
