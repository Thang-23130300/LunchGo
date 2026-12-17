import { Outlet, ScrollRestoration, useLocation, useMatch } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import SiteFooter from '@/components/SiteFooter'
import SiteHeader from '@/components/SiteHeader'
import { selectAuthLoading, selectCurrentUser } from '@/features/auth/authSlice'
import { createSiteNavigation } from './siteNavigation'
import { buildLoginHref } from '@/features/auth/loginForm'
import { useOrders } from '@/features/orders/useOrders'

function CustomerLayout({ loading = false }: { loading?: boolean }) {
  const location = useLocation()
  const isHome = useMatch('/') !== null
  const isMenu = useMatch('/menu') !== null
  const isProduct = useMatch('/product/:id') !== null
  const isAccountUI = /^\/(login|register|account)(\/|$)/.test(location.pathname)
  const user = useAppSelector(selectCurrentUser)
  // Reconcile API history before the customer visits Account or Orders.
  useOrders(user?.id ?? null)
  const authLoading = useAppSelector(selectAuthLoading)
  const cartQuantity = useAppSelector((state) =>
    state.cart.items.reduce((quantity, item) => quantity + item.quantity, 0),
  )

  const fromMenu: unknown = (location.state as { fromMenu?: unknown } | null)?.fromMenu
  const savedMenuHref = typeof fromMenu === 'string' && (fromMenu === '/menu' || fromMenu.startsWith('/menu?'))
    ? fromMenu
    : '/menu'
  const menuHref = isMenu ? `/menu${location.search}` : savedMenuHref
  const loginHref = /^\/login\/?$/i.test(location.pathname)
    ? `/login${location.search}`
    : buildLoginHref(location.pathname + location.search + location.hash)
  const navigation = createSiteNavigation(menuHref, user || authLoading ? '/account' : loginHref)

  return (
    <div className={`site-shell${isProduct ? ' site-shell--product' : ''}${isAccountUI ? ' site-shell--account-ui' : ''}`}>
      <ScrollRestoration />
      <a className="site-skip-link" href="#noi-dung-chinh">Bỏ qua đến nội dung chính</a>
      <SiteHeader menuHref={menuHref} cartQuantity={cartQuantity} navigation={navigation} user={user} authLoading={authLoading} />
      <main id="noi-dung-chinh" tabIndex={-1} aria-busy={loading || undefined} className={isHome ? 'page-content' : 'page-content page-content--inner'}>
        {loading ? <p className={isHome ? 'site-container py-4' : undefined} role="status">Đang tải dữ liệu LunchGo...</p> : <Outlet context={menuHref} />}
      </main>
      <SiteFooter menuHref={menuHref} compact={!isHome && !isProduct} navigation={navigation} />
    </div>
  )
}

export default CustomerLayout
