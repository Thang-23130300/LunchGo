import { Navigate, Link, useLocation, useOutletContext, useSearchParams } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import Breadcrumb from '@/components/Breadcrumb'
import { selectIsAuthenticated } from '@/features/auth/authSlice'
import { buildLoginHref } from '@/features/auth/loginForm'
import { useRegisterForm } from '@/features/auth/useRegisterForm'
import type { RegisterFields } from '@/features/auth/registerForm'
import '@/styles/login.scss'

const INPUTS: { key: keyof RegisterFields; label: string; placeholder: string; type: string; autoComplete: string }[] = [
  { key: 'fullName', label: 'Họ và tên', placeholder: 'Nhập họ và tên', type: 'text', autoComplete: 'name' },
  { key: 'username', label: 'Tên đăng nhập', placeholder: 'Nhập tên đăng nhập', type: 'text', autoComplete: 'username' },
  { key: 'email', label: 'Email', placeholder: 'Nhập địa chỉ email', type: 'email', autoComplete: 'email' },
  { key: 'phone', label: 'Số điện thoại', placeholder: 'Nhập số điện thoại', type: 'tel', autoComplete: 'tel' },
  { key: 'password', label: 'Mật khẩu', placeholder: 'Nhập mật khẩu', type: 'password', autoComplete: 'new-password' },
  { key: 'confirmPassword', label: 'Xác nhận mật khẩu', placeholder: 'Nhập lại mật khẩu', type: 'password', autoComplete: 'new-password' },
]

function RegisterPage() {
  usePageTitle('Đăng ký')
  const menuHref = useOutletContext<string>()
  const [searchParams] = useSearchParams()
  const { state } = useLocation()
  const returnTo = searchParams.get('returnTo') ?? (state as { returnTo?: unknown } | null)?.returnTo
  const loginHref = returnTo ? buildLoginHref(returnTo) : '/login'
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const {
    fields, fieldErrors, loading, status, apiError, showPassword, setShowPassword,
    showConfirmPassword, setShowConfirmPassword, errorRef, changeField, blurField, submit,
  } = useRegisterForm()
  if (isAuthenticated) return <Navigate to="/" replace state={{ fromMenu: menuHref }} />

  return (
    <section className="login-page register-page" aria-labelledby="register-title">
      <Breadcrumb items={[{ label: 'Đăng ký' }]} />
      <div className="login-page__content">
        <h1 id="register-title">Đăng ký</h1>
        <p className="login-page__intro">Tạo tài khoản để đặt món cùng LunchGo.</p>
        <form className="login-form" aria-label="Đăng ký tài khoản LunchGo" aria-busy={loading} noValidate onSubmit={submit}>
          {INPUTS.map(({ key, label, placeholder, type, autoComplete }) => {
            const password = type === 'password'
            const visible = key === 'password' ? showPassword : showConfirmPassword
            const errorId = `register-${key}-error`
            const input = (
              <input id={`register-${key}`} name={key} type={password && visible ? 'text' : type}
                autoComplete={autoComplete} autoCapitalize={key === 'username' ? 'none' : undefined}
                spellCheck={key === 'username' ? false : undefined} required placeholder={placeholder}
                value={fields[key]} disabled={loading || status === 'success'}
                aria-invalid={!!fieldErrors[key] || undefined}
                aria-describedby={[fieldErrors[key] ? errorId : '', key === 'password' ? 'register-password-hint' : ''].filter(Boolean).join(' ') || undefined}
                onChange={(event) => changeField(key, event.target.value)} onBlur={() => blurField(key)} />
            )
            return (
              <div className="login-form__field" key={key}>
                <label htmlFor={`register-${key}`}>{label} <span className="login-form__required" aria-hidden="true">*</span></label>
                {password ? <div className="login-form__password">
                  {input}
                  <button className="login-form__toggle" type="button" disabled={loading || status === 'success'}
                    aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${key === 'confirmPassword' ? 'mật khẩu xác nhận' : 'mật khẩu'}`}
                    aria-pressed={visible} aria-controls={`register-${key}`}
                    onClick={() => key === 'password' ? setShowPassword(!visible) : setShowConfirmPassword(!visible)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" />{visible && <path d="m3 3 18 18" />}
                    </svg>
                  </button>
                </div> : input}
                {key === 'password' && <p className="login-form__hint" id="register-password-hint">Tối thiểu 8 ký tự.</p>}
                {fieldErrors[key] && <p className="login-form__field-error" id={errorId}>{fieldErrors[key]}</p>}
              </div>
            )
          })}
          <button className="site-button site-button--primary login-form__submit" type="submit" disabled={loading || status === 'success'}>
            {loading ? 'Đang đăng ký…' : status === 'success' ? 'Đã gửi yêu cầu mô phỏng' : 'Đăng ký'}
          </button>
          {apiError && <div ref={errorRef} className="login-form__error" role="alert" tabIndex={-1}><p>{apiError}</p><button className="site-button" type="submit" disabled={loading}>Thử lại</button></div>}
          {status === 'success' && <p className="login-form__notice" role="status">DummyJSON đã nhận yêu cầu đăng ký mô phỏng. Dịch vụ không lưu tài khoản mới; tài khoản này chưa thể dùng để đăng nhập.</p>}
          <p className="login-form__switch">Đã có tài khoản? <Link to={loginHref} state={{ fromMenu: menuHref }}>Đăng nhập</Link></p>
        </form>
      </div>
    </section>
  )
}

export default RegisterPage
