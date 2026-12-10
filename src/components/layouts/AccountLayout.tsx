import { NavLink, Outlet, useMatch, useOutletContext } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import Breadcrumb from '@/components/Breadcrumb'
import { logout, selectCurrentUser } from '@/features/auth/authSlice'
import { accountLinks } from '@/features/account/accountNavigation'
import type { UserProfile } from '@/models/auth'
import '@/styles/account.scss'

export type AccountContext = { user: UserProfile; menuHref: string }

function AccountLayout() {
  const user = useAppSelector(selectCurrentUser)
  const dispatch = useAppDispatch()
  const menuHref = useOutletContext<string>()
  const isOrders = useMatch('/account/orders/*') !== null
  const isFavorites = useMatch('/account/favorites') !== null
  const title = isOrders ? 'Đơn hàng của tôi' : isFavorites ? 'Món yêu thích' : 'Tài khoản của tôi'
  usePageTitle(title)
  if (!user) return null

  const section = isOrders ? 'Đơn hàng' : isFavorites ? 'Yêu thích' : null
  return (
    <section className="account-page" aria-labelledby="account-title">
      <Breadcrumb items={section ? [{ label: 'Tài khoản', to: '/account' }, { label: section }] : [{ label: 'Tài khoản' }]} />
      <header className="account-page__heading">
        <h1 id="account-title">{title}</h1>
        <p>{isOrders ? 'Lịch sử đơn hàng của tài khoản của bạn.' : isFavorites ? 'Các món bạn đã lưu để đặt lại khi cần.' : 'Thông tin dùng để đặt món và nhận hàng.'}</p>
      </header>
      <div className="account-page__grid">
        <aside className="account-sidebar">
          <h2>Tài khoản</h2>
          <nav aria-label="Điều hướng tài khoản">
            {accountLinks.map((item) => <NavLink key={item.to} {...item} state={{ fromMenu: menuHref }}>{item.label}</NavLink>)}
            <button type="button" onClick={() => dispatch(logout())}>Đăng xuất</button>
          </nav>
        </aside>
        <div className="account-page__main" key={user.id}>
          <Outlet context={{ user, menuHref } satisfies AccountContext} />
        </div>
      </div>
    </section>
  )
}

export default AccountLayout
