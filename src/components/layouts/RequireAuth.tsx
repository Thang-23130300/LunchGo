import { Link, Navigate, Outlet, useLocation, useOutletContext, useRevalidator } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { restoreSession, selectAuth } from '@/features/auth/authSlice'
import { buildLoginHref } from '@/features/auth/loginForm'

function RequireAuth() {
  const auth = useAppSelector(selectAuth)
  const dispatch = useAppDispatch()
  const location = useLocation()
  const menuHref = useOutletContext<string>()
  const { revalidate } = useRevalidator()
  const loginHref = buildLoginHref(location.pathname + location.search + location.hash)

  if (auth.status === 'idle' || auth.status === 'loading') {
    return <p role="status">Đang kiểm tra phiên đăng nhập…</p>
  }
  if (!auth.user && auth.tokens && auth.error) {
    return (
      <section className="page-note">
        <h1>Chưa thể xác nhận tài khoản</h1>
        <p role="alert">{auth.error.message}</p>
        <div className="d-flex flex-wrap gap-3 mt-3">
          <button className="site-button site-button--primary" type="button" onClick={async () => {
            const result = await dispatch(restoreSession())
            if (restoreSession.fulfilled.match(result)) void revalidate()
          }}>Thử lại</button>
          <Link className="site-button" to={loginHref} state={{ fromMenu: menuHref }}>Đăng nhập lại</Link>
        </div>
      </section>
    )
  }
  if (!auth.user || auth.status !== 'authenticated') {
    return <Navigate to={loginHref} replace state={{ fromMenu: menuHref }} />
  }
  return <Outlet key={auth.user.id} context={menuHref} />
}

export default RequireAuth
