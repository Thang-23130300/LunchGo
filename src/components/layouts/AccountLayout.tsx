import { useRef, useState } from 'react'
import { NavLink, Outlet, useMatch, useOutletContext } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import Breadcrumb from '@/components/Breadcrumb'
import { logout, selectCurrentUser } from '@/features/auth/authSlice'
import { accountLinks } from '@/features/account/accountNavigation'
import type { UserProfile } from '@/models/auth'
import '@/styles/account.scss'

export type AccountContext = { user: UserProfile; menuHref: string }

export function AccountAvatar({ user }: { user: UserProfile }) {
  const [failed, setFailed] = useState(false)
  return user.image && !failed
    ? <img className="account-avatar" src={user.image} alt="" width="52" height="52" onError={() => setFailed(true)} />
    : <span className="account-avatar account-avatar--fallback" aria-hidden="true">{(user.firstName || user.username).charAt(0).toUpperCase()}</span>
}

function AccountIcon({ name }: { name: string }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    {name === '/account' && <><circle cx="12" cy="7" r="4" /><path d="M4 22v-3a8 8 0 0 1 16 0v3" /></>}
    {name.endsWith('favorites') && <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />}
    {name.endsWith('orders') && <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>}
    {name.endsWith('vouchers') && <><rect x="2" y="7" width="20" height="10" rx="2" /><path d="M9 7v10M6 11h.01M6 13h.01" /></>}
    {name === 'logout' && <><path d="M13 3h7v18h-7M3 12h12m-4-4 4 4-4 4" /></>}
  </svg>
}

function AccountLayout() {
  const logoutDialog = useRef<HTMLDialogElement>(null)
  const user = useAppSelector(selectCurrentUser)
  const dispatch = useAppDispatch()
  const menuHref = useOutletContext<string>()
  const isOrders = useMatch('/account/orders/*') !== null
  const isOrderDetail = useMatch('/account/orders/:orderId') !== null
  const isFavorites = useMatch('/account/favorites') !== null
  const isVouchers = useMatch('/account/vouchers') !== null
  const title = isOrders ? 'Đơn hàng của tôi' : isFavorites ? 'Món yêu thích' : isVouchers ? 'Voucher của tôi' : 'Tài khoản của tôi'
  usePageTitle(title)
  if (!user) return null

  const section = isOrders ? 'Đơn hàng' : isFavorites ? 'Yêu thích' : isVouchers ? 'Voucher' : 'Hồ sơ'
  return (
    <section className="account-page" aria-labelledby={isOrderDetail ? undefined : 'account-title'}>
      {!isOrderDetail && <Breadcrumb items={section ? [{ label: 'Tài khoản', to: '/account' }, { label: section }] : [{ label: 'Tài khoản' }]} />}
      {!isOrderDetail && <header className="account-page__heading">
        <h1 id="account-title">{title}</h1>
        <p>{isOrders ? 'Lịch sử đơn hàng của tài khoản của bạn.' : isFavorites ? 'Các món bạn đã lưu để đặt lại khi cần.' : isVouchers ? 'Danh sách voucher của tài khoản bạn.' : 'Quản lý thông tin cá nhân và theo dõi các đơn hàng của bạn.'}</p>
      </header>}
      <div className="account-page__grid">
        <aside className="account-sidebar">
          <div className="account-sidebar__identity">
            <AccountAvatar key={user.id} user={user} />
            <div><strong>{user.firstName} {user.lastName}</strong><p>Thành viên LunchGo</p></div>
          </div>
          <nav aria-label="Điều hướng tài khoản">
            {accountLinks.map((item) => <NavLink key={item.to} {...item} state={{ fromMenu: menuHref }}><AccountIcon name={item.to} />{item.label}</NavLink>)}
            <button className="account-sidebar__logout" type="button" onClick={() => logoutDialog.current?.showModal()}><AccountIcon name="logout" />Đăng xuất</button>
          </nav>
        </aside>
        <div className="account-page__main" key={user.id}>
          <Outlet context={{ user, menuHref } satisfies AccountContext} />
        </div>
      </div>
      <dialog className="account-logout-dialog" ref={logoutDialog} aria-labelledby="logout-dialog-title">
        <h2 id="logout-dialog-title">Đăng xuất tài khoản?</h2>
        <p>Bạn có muốn kết thúc phiên đăng nhập hiện tại?</p>
        <div className="account-form__actions">
          <button className="site-button" type="button" autoFocus onClick={() => logoutDialog.current?.close()}>Ở lại</button>
          <button className="site-button site-button--primary" type="button" onClick={() => { logoutDialog.current?.close(); dispatch(logout()) }}>Đăng xuất</button>
        </div>
      </dialog>
    </section>
  )
}

export default AccountLayout
