
import { useMemo, useSyncExternalStore } from 'react'
import type { Favorite } from '@/models'
import { useLocation, useNavigate, useOutletContext } from 'react-router'
import { buildLoginHref } from '@/features/auth/loginForm'
import { useAppSelector } from '@/app/hooks'
import {
  selectCurrentUserId,
  selectIsAuthenticated,
  selectAuthLoading,
} from '@/features/auth/authSlice'

import {
  getFavorites,
  subscribeFavorites,
  toggleFavorite as updateFavorite,
} from './favoritesStore'

export function useFavorites() {
  const userId = useAppSelector(selectCurrentUserId)
  const isAuthenticated = useAppSelector(
    selectIsAuthenticated,
  )
  const authLoading = useAppSelector(selectAuthLoading)

  const navigate = useNavigate()
  const location = useLocation()
  const menuHref = useOutletContext<string>()

  const activeUserId = isAuthenticated ? userId : null

  const favoriteIds = useSyncExternalStore(
    subscribeFavorites,
    () => getFavorites(activeUserId),
  )
  const favorites = useMemo<Favorite[]>(() => activeUserId === null ? [] :
    favoriteIds.map((productId) => ({ userId: activeUserId, productId })), [activeUserId, favoriteIds])

  function isFavorite(productId: string): boolean {
    return favoriteIds.includes(productId)
  }

  function toggleFavorite(productId: string): void {
    if (authLoading) return

    if (activeUserId === null) {
      const returnTo =
        location.pathname +
        location.search +
        location.hash

      navigate(
        buildLoginHref(returnTo),
        { state: { fromMenu: menuHref } },
      )

      return
    }

    updateFavorite(activeUserId, productId)
  }

  return {
    favorites,
    favoriteIds,
    isFavorite,
    toggleFavorite,
    isAuthenticated,
    authLoading,
  }
}
