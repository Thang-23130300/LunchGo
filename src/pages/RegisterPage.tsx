import { Navigate, useOutletContext } from 'react-router'
import { Link } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import Breadcrumb from '@/components/Breadcrumb'
import { selectIsAuthenticated } from '@/features/auth/authSlice'
import { useRegisterForm } from '@/features/auth/useRegisterForm'
import '@/styles/login.scss'

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
      {visible && <path d="m3 3 18 18" />}
    </svg>
  )
}

function RegisterPage() {
  usePageTitle('Đăng ký')
  const menuHref = useOutletContext<string>()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const {
    fields, fieldErrors, loading, status, apiError,
    showPassword, setShowPassword,
    showConfirmPassword, setShowConfirmPassword,
    firstNameRef, errorRef,
    changeField, blurField, submit,
  } = useRegisterForm()

  if (isAuthenticated) return <Navigate to="/" replace state={{ fromMenu: menuHref }} />

  return (
    <section className="login-page" aria-labelledby="register-title">
      <Breadcrumb items={[{ label: 'Đăng ký' }]} />
      <div className="login-page__content">
        <h1 id="register-title">Đăng ký</h1>
        {loading && <p className="visually-hidden" role="status">Đang tạo tài khoản…</p>}
        {status === 'success' && (
          <p className="visually-hidden" role="status">Đăng ký thành công! Đang chuyển hướng…</p>
        )}
        <form
          className="login-form"
          aria-label="Đăng ký tài khoản LunchGo"
          aria-busy={loading}
          noValidate
          onSubmit={submit}
        >
          {/* Họ và tên */}
          <div className="login-form__field">
            <label htmlFor="register-firstname">Họ và tên</label>
            <input
              ref={firstNameRef}
              id="register-firstname"
              name="firstName"
              type="text"
              autoComplete="given-name"
              required
              value={fields.firstName}
              disabled={loading}
              aria-invalid={!!fieldErrors.firstName || undefined}
              aria-describedby={fieldErrors.firstName ? 'register-firstname-error' : undefined}
              placeholder="Họ"
              onChange={(e) => changeField('firstName', e.target.value)}
              onBlur={() => blurField('firstName')}
            />
            {fieldErrors.firstName && (
              <p className="login-form__field-error" id="register-firstname-error">{fieldErrors.firstName}</p>
            )}
          </div>

          {/* Tên (lastName) — inline bên dưới họ, không có label riêng */}
          <div className="login-form__field">
            <label htmlFor="register-lastname" className="visually-hidden">Tên</label>
            <input
              id="register-lastname"
              name="lastName"
              type="text"
              autoComplete="family-name"
              required
              value={fields.lastName}
              disabled={loading}
              aria-invalid={!!fieldErrors.lastName || undefined}
              aria-describedby={fieldErrors.lastName ? 'register-lastname-error' : undefined}
              placeholder="Tên"
              onChange={(e) => changeField('lastName', e.target.value)}
              onBlur={() => blurField('lastName')}
            />
            {fieldErrors.lastName && (
              <p className="login-form__field-error" id="register-lastname-error">{fieldErrors.lastName}</p>
            )}
          </div>

          {/* Email */}
          <div className="login-form__field">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={fields.email}
              disabled={loading}
              aria-invalid={!!fieldErrors.email || undefined}
              aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
              onChange={(e) => changeField('email', e.target.value)}
              onBlur={() => blurField('email')}
            />
            {fieldErrors.email && (
              <p className="login-form__field-error" id="register-email-error">{fieldErrors.email}</p>
            )}
          </div>

          {/* Tên đăng nhập */}
          <div className="login-form__field">
            <label htmlFor="register-username">Tên đăng nhập</label>
            <input
              id="register-username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={fields.username}
              disabled={loading}
              aria-invalid={!!fieldErrors.username || undefined}
              aria-describedby={fieldErrors.username ? 'register-username-error' : undefined}
              onChange={(e) => changeField('username', e.target.value)}
              onBlur={() => blurField('username')}
            />
            {fieldErrors.username && (
              <p className="login-form__field-error" id="register-username-error">{fieldErrors.username}</p>
            )}
          </div>

          {/* Mật khẩu */}
          <div className="login-form__field">
            <label htmlFor="register-password">Mật khẩu</label>
            <div className="login-form__password">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={fields.password}
                disabled={loading}
                aria-invalid={!!fieldErrors.password || undefined}
                aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
                onChange={(e) => changeField('password', e.target.value)}
                onBlur={() => blurField('password')}
              />
              <button
                className="login-form__toggle"
                type="button"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                aria-pressed={showPassword}
                aria-controls="register-password"
                disabled={loading}
                onClick={() => setShowPassword(!showPassword)}
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>
            {fieldErrors.password && (
              <p className="login-form__field-error" id="register-password-error">{fieldErrors.password}</p>
            )}
          </div>

          {/* Xác nhận mật khẩu */}
          <div className="login-form__field">
            <label htmlFor="register-confirm-password">Xác nhận mật khẩu</label>
            <div className="login-form__password">
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={fields.confirmPassword}
                disabled={loading}
                aria-invalid={!!fieldErrors.confirmPassword || undefined}
                aria-describedby={fieldErrors.confirmPassword ? 'register-confirm-error' : undefined}
                onChange={(e) => changeField('confirmPassword', e.target.value)}
                onBlur={() => blurField('confirmPassword')}
              />
              <button
                className="login-form__toggle"
                type="button"
                aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                aria-pressed={showConfirmPassword}
                aria-controls="register-confirm-password"
                disabled={loading}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <EyeIcon visible={showConfirmPassword} />
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="login-form__field-error" id="register-confirm-error">{fieldErrors.confirmPassword}</p>
            )}
          </div>

          <button
            className="site-button site-button--primary login-form__submit"
            type="submit"
            disabled={loading || status === 'success'}
          >
            {loading ? 'Đang đăng ký…' : status === 'success' ? 'Đăng ký thành công!' : 'Đăng ký'}
          </button>

          {apiError && (
            <div
              ref={errorRef}
              className="login-form__error"
              id="register-api-error"
              role="alert"
              tabIndex={-1}
            >
              <p>{apiError}</p>
              <button className="site-button" type="submit" disabled={loading}>Thử lại</button>
            </div>
          )}

          <div style={{ marginTop: 14 }}>
            <Link
              to="/login"
              className="site-button"
              style={{ display: 'flex', justifyContent: 'center', width: '100%', minHeight: 42, borderRadius: 0, fontSize: 13, alignItems: 'center', boxSizing: 'border-box' }}
            >
              Đã có tài khoản?&nbsp;<span style={{ color: 'var(--site-primary)', textDecoration: 'underline' }}>Đăng nhập</span>
            </Link>
          </div>
        </form>
      </div>
    </section>
  )
}

export default RegisterPage
