import { store } from './store'
import { restoreSession } from '@/features/auth/authSlice'

let initialization: Promise<void> | undefined

export function initializeAuthSession(): Promise<void> {
  initialization ??= store.dispatch(restoreSession()).then(() => undefined)
  return initialization
}
