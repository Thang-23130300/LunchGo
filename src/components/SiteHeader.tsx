import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useMatch } from 'react-router'
import { useAppDispatch } from '@/app/hooks'
import { logout } from '@/features/auth/authSlice'
import { accountLinks } from '@/features/account/accountNavigation'
import type { UserProfile } from '@/models/auth'
import type { SiteNavigation } from '@/components/layouts/siteNavigation'

type SiteHeaderProps = {
  menuHref: string
  cartQuantity: number
  navigation: SiteNavigation
  user: UserProfile | null
  authLoading: boolean
}

function HeaderIcon({ name }: { name: 'favorites' | 'cart' | 'account' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {name === 'favorites' && <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />}
      {name === 'cart' && <><path d="M2 3h3l3 12h11l3-9H6" /><circle cx="9" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></>}
      {name === 'account' && <><circle cx="12" cy="7" r="4" /><path d="M4 22v-3a8 8 0 0 1 16 0v3" /></>}
    </svg>
  )
}

function SiteHeader({ menuHref, cartQuantity, navigation, user, authLoading }: SiteHeaderProps) {
  const dispatch = useAppDispatch()
  const { key } = useLocation()
  const productRoute = useMatch('/product/:id')
  const accountRoute = useMatch('/account/*')
  const ordersRoute = useMatch('/orders/*')
  const authRoute = /^\/(login|register)\/?$/.test(useLocation().pathname)
  const accountMenu = useRef<HTMLDetailsElement>(null)
  const navigationState = { fromMenu: menuHref }
  const primaryLinks = [navigation.home, navigation.menu, navigation.cart, { id: 'checkout', to: '/checkout', label: 'Thanh toán' }]

  function closeAccountMenu() {
    if (accountMenu.current) accountMenu.current.open = false
  }

  useEffect(() => { closeAccountMenu() }, [key])
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !accountMenu.current?.contains(event.target)) closeAccountMenu()
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  return (
    <header className="site-header">
      <div className="site-container site-header__inner">
        <Link className="site-brand" to={navigation.home.to} state={navigationState} aria-label="LunchGo">
          <span className="site-brand__mark" aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 3c-3 2-4 5-4 9h4m0-9v18" /></svg></span>
          <span>Lunch <span className="site-brand__accent">Go.</span></span>
        </Link>
        <nav className="site-nav" aria-label="Điều hướng chính">
          {primaryLinks.map(({ id, to, label }) => (
            <NavLink key={id} to={to} state={navigationState} end data-active={id === 'menu' && !!productRoute || undefined}>
              {label}
            </NavLink>
          ))}
        </nav>
        <nav className="site-header__actions" aria-label="Điều hướng cá nhân">
          <NavLink className="site-favorites-link" to={navigation.favorites.to} state={navigationState} aria-label="Yêu thích">
            <HeaderIcon name="favorites" /><span className="site-action-label">Yêu thích</span>
          </NavLink>
          <NavLink className="site-cart-link" to={navigation.cart.to} state={navigationState} aria-label={cartQuantity > 0 ? `Giỏ hàng (${cartQuantity} món)` : 'Giỏ hàng'}>
            <HeaderIcon name="cart" /><span className="site-action-label">Giỏ hàng</span>
            {cartQuantity > 0 && <span className="site-cart-link__quantity" aria-hidden="true">{cartQuantity > 99 ? '99+' : cartQuantity}</span>}
          </NavLink>
          {authLoading ? (
            <span className="site-account-link site-account-link--loading" role="status" aria-label="Đang tải tài khoản">
              <HeaderIcon name="account" /><span className="site-action-label">Đang tải…</span>
            </span>
          ) : user ? (
            <details className="site-account-menu" ref={accountMenu} onKeyDown={(event) => {
              if (event.key === 'Escape') {
                closeAccountMenu()
                accountMenu.current?.querySelector('summary')?.focus()
              }
            }}>
              <summary className="site-account-link" aria-label={`Tài khoản ${user.username}`} data-active={!!accountRoute || !!ordersRoute || undefined} title={`Tài khoản ${user.username}`}>
                <HeaderIcon name="account" /><span className="site-action-label site-account-name">{user.firstName || user.username}</span>
              </summary>
              <div className="site-account-menu__panel">
                <strong>{user.firstName} {user.lastName}</strong>
                <p>@{user.username}</p>
                <nav className="site-account-menu__links" aria-label="Lối tắt tài khoản">
                  {accountLinks.map(({ to, label }) => <Link key={to} to={to} state={navigationState} onClick={closeAccountMenu}>{label}</Link>)}
                </nav>
                <button className="site-button" type="button" onClick={() => {
                  if (window.confirm('Bạn có muốn đăng xuất tài khoản?')) { closeAccountMenu(); dispatch(logout()) }
                }}>Đăng xuất</button>
              </div>
            </details>
          ) : (
            <NavLink className="site-account-link" data-active={authRoute || undefined} to={navigation.account.to} state={navigationState} aria-label="Tài khoản" title="Đăng nhập tài khoản">
              <HeaderIcon name="account" /><span className="site-action-label">Tài khoản</span>
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader
