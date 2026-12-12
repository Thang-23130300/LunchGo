import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { fetchUserProfile, selectProfileError, selectProfileStatus } from '@/features/auth/authSlice'
import { getAccountContact, saveProfileExtras, validateProfileExtras, type ProfileFieldErrors } from '@/features/account/accountProfile'
import { useReputation } from '@/features/reputation/useReputation'
import type { ReputationTier, ReputationEvent } from '@/models/reputation'
import type { AccountContext } from '@/components/layouts/AccountLayout'
import type { UserProfile } from '@/models/auth'

function AccountAvatar({ user }: { user: UserProfile }) {
  const [failedSource, setFailedSource] = useState<string | null>(null)
  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() || user.username.charAt(0).toUpperCase()
  return user.image && failedSource !== user.image
    ? <img className="account-avatar" src={user.image} alt="" width="64" height="64" onError={() => setFailedSource(user.image)} />
    : <span className="account-avatar account-avatar--fallback" aria-hidden="true">{initials}</span>
}

// ── Reputation helpers ────────────────────────────────────────────────────────

const TIER_LABEL: Record<ReputationTier, string> = {
  bronze: 'Đồng',
  silver: 'Bạc',
  gold: 'Vàng',
  diamond: 'Kim cương',
}

const TIER_ICON: Record<ReputationTier, string> = {
  bronze: '🥉',
  silver: '🥈',
  gold: '🥇',
  diamond: '💎',
}

const EVENT_LABEL: Record<ReputationEvent['type'], string> = {
  order_completed: 'Đơn hoàn tất',
  order_cancelled: 'Hủy đơn',
  no_pickup: 'Không nhận món',
  repeat_violation: 'Tái vi phạm',
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

/** Section điểm uy tín — hiển thị điểm, hạng và lịch sử cộng/trừ. */
function ReputationSection({ userId }: { userId: number }) {
  const rep = useReputation(userId)

  const score = rep.score
  const tier = rep.tier
  const events = [...(rep.record?.events ?? [])].sort(
    (a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime(),
  )
  const banned = rep.banned

  const scorePercent = Math.round((score / 100) * 100)

  return (
    <section className="account-card account-reputation" aria-labelledby="reputation-title">
      <h2 id="reputation-title">Điểm uy tín</h2>

      {/* Cảnh báo bị cấm */}
      {banned && (
        <div className="reputation-banned-notice" role="alert">
          <strong>⛔ Tài khoản bị tạm khóa mua hàng</strong>
          <p>Do không nhận hàng khi đang ở hạng Đồng. Quyền mua hàng sẽ được khôi phục vào đầu tháng tiếp theo.</p>
        </div>
      )}

      {/* Điểm + hạng */}
      <div className="reputation-summary">
        <div className="reputation-score-block">
          <span className="reputation-score">{score}</span>
          <span className="reputation-score-max">/100</span>
        </div>
        <div className={`reputation-tier-badge reputation-tier-badge--${tier}`}>
          <span aria-hidden="true">{TIER_ICON[tier]}</span>
          {TIER_LABEL[tier]}
        </div>
      </div>

      {/* Thanh tiến trình */}
      <div className="reputation-bar" role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} aria-label={`Điểm uy tín: ${score}/100`}>
        <div className="reputation-bar__fill" style={{ width: `${scorePercent}%` }} />
      </div>

      {/* Phân loại ngưỡng */}
      <div className="reputation-tiers-hint">
        <span>0 Đồng</span>
        <span>40 Bạc</span>
        <span>60 Vàng</span>
        <span>80 Kim cương</span>
      </div>

      {/* Giới hạn theo hạng */}
      <div className="reputation-limits">
        <h3>Quyền đặt hàng theo hạng</h3>
        <ul className="reputation-limits__list">
          {([
            { t: 'bronze' as const, label: '🥉 Đồng (0–39)', limit: '2 loại món/đơn' },
            { t: 'silver' as const, label: '🥈 Bạc (40–59)', limit: '4 loại món/đơn' },
            { t: 'gold' as const, label: '🥇 Vàng (60–79)', limit: '6 loại món/đơn' },
            { t: 'diamond' as const, label: '💎 Kim cương (80–100)', limit: 'Không giới hạn' },
          ] as const).map(({ t, label, limit }) => (
            <li key={t} className={`reputation-limits__item${tier === t ? ' reputation-limits__item--active' : ''}`}>
              <span>{label}</span>
              <span>{limit}</span>
            </li>
          ))}
        </ul>
        <p className="reputation-limits__note">
          Hạng Đồng: 1 lần không nhận món → tài khoản bị khóa mua đến đầu tháng sau.
        </p>
      </div>

      {/* Lịch sử */}
      <div className="reputation-history-section">
        <h3>Lịch sử điểm</h3>
        {events.length === 0 ? (
          <p className="reputation-history-empty">Chưa có thay đổi điểm nào.</p>
        ) : (
          <ul className="reputation-history">
            {events.map((e, i) => (
              <li key={`${e.orderId}-${i}`} className={`reputation-history__item reputation-history__item--${e.delta > 0 ? 'positive' : 'negative'}`}>
                <div className="reputation-history__meta">
                  <span className="reputation-history__type">{EVENT_LABEL[e.type]}</span>
                  <span className="reputation-history__date">{formatDate(e.appliedAt)}</span>
                </div>
                <div className="reputation-history__right">
                  <span className="reputation-history__order">#{e.orderId}</span>
                  <span className="reputation-history__delta">
                    {e.delta > 0 ? `+${e.delta}` : e.delta}
                  </span>
                </div>
                {e.note && <p className="reputation-history__note">{e.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

// ── Profile ───────────────────────────────────────────────────────────────────

function ProfileDetails({ user, menuHref }: AccountContext) {
  const [saved, setSaved] = useState(() => getAccountContact(user))
  const [values, setValues] = useState(saved)
  const [errors, setErrors] = useState<ProfileFieldErrors>({})
  const [result, setResult] = useState<'saved' | 'failed' | null>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const addressRef = useRef<HTMLTextAreaElement>(null)

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validation = validateProfileExtras(values)
    setErrors(validation)
    setResult(null)
    if (validation.phone || validation.address) {
      if (validation.phone) phoneRef.current?.focus()
      else addressRef.current?.focus()
      return
    }
    const next = { phone: values.phone.trim(), address: values.address.trim() }
    if (saveProfileExtras(user.id, next)) {
      setSaved(next)
      setValues(next)
      setResult('saved')
    } else setResult('failed')
  }

  return (
    <>
      <article className="account-card" aria-labelledby="profile-name">
        <div className="account-profile__identity">
          <AccountAvatar user={user} />
          <div><h2 id="profile-name">{user.firstName} {user.lastName}</h2><p>@{user.username}</p></div>
        </div>
        <dl className="account-profile__details">
          <dt>Email</dt><dd>{user.email || 'Chưa bổ sung'}</dd>
          <dt>Điện thoại</dt><dd>{saved.phone || 'Chưa bổ sung'}</dd>
          <dt>Địa chỉ mặc định</dt><dd>{saved.address || 'Chưa bổ sung'}</dd>
        </dl>
      </article>
      <section className="account-card account-profile__edit" aria-labelledby="profile-edit-title">
        <h2 id="profile-edit-title">Thông tin bổ sung</h2>
        <p>Cập nhật thông tin liên hệ và địa chỉ nhận hàng của bạn.</p>
        <form aria-label="Cập nhật thông tin bổ sung" noValidate onSubmit={save}>
          <div className="account-form__field">
            <label htmlFor="account-phone">Số điện thoại</label>
            <input id="account-phone" ref={phoneRef} name="phone" type="tel" autoComplete="tel" value={values.phone}
              aria-invalid={!!errors.phone || undefined} aria-describedby={errors.phone ? 'account-phone-error' : undefined}
              onChange={(event) => { setValues({ ...values, phone: event.target.value }); setErrors({ ...errors, phone: undefined }); setResult(null) }} />
            {errors.phone && <p id="account-phone-error" className="account-form__error">{errors.phone}</p>}
          </div>
          <div className="account-form__field">
            <label htmlFor="account-address">Địa chỉ mặc định</label>
            <textarea id="account-address" ref={addressRef} name="address" autoComplete="street-address" rows={3} value={values.address}
              aria-invalid={!!errors.address || undefined} aria-describedby={errors.address ? 'account-address-error' : undefined}
              onChange={(event) => { setValues({ ...values, address: event.target.value }); setErrors({ ...errors, address: undefined }); setResult(null) }} />
            {errors.address && <p id="account-address-error" className="account-form__error">{errors.address}</p>}
          </div>
          <p className="account-form__note">Thông tin được lưu trên trình duyệt này cho tài khoản @{user.username}.</p>
          <button className="site-button site-button--primary" type="submit">Lưu thay đổi</button>
          {result === 'saved' && <p className="account-form__success" role="status">Đã lưu thông tin bổ sung.</p>}
          {result === 'failed' && <p className="account-form__error" role="alert">Không thể lưu thông tin trên thiết bị này. Vui lòng thử lại.</p>}
        </form>
      </section>
      <div className="account-actions">
        <Link className="site-button" to="/account/orders" state={{ fromMenu: menuHref }}>Xem đơn hàng</Link>
        <Link className="site-button" to="/account/favorites" state={{ fromMenu: menuHref }}>Xem món yêu thích</Link>
      </div>
      <ReputationSection userId={user.id} />
    </>
  )
}

function AccountProfilePage() {
  const { user, menuHref } = useOutletContext<AccountContext>()
  const dispatch = useAppDispatch()
  const status = useAppSelector(selectProfileStatus)
  const error = useAppSelector(selectProfileError)
  useEffect(() => { if (status === 'idle') void dispatch(fetchUserProfile()) }, [dispatch, status])

  if (status === 'idle' || status === 'loading') return <div className="account-card" aria-busy="true"><p role="status">Đang tải hồ sơ tài khoản…</p></div>
  if (status === 'error') return (
    <div className="account-card">
      <p role="alert">{error?.message ?? 'Không thể tải hồ sơ tài khoản.'}</p>
      <button className="site-button" type="button" onClick={() => void dispatch(fetchUserProfile())}>Thử lại hồ sơ</button>
    </div>
  )
  return <ProfileDetails key={user.id} user={user} menuHref={menuHref} />
}

export default AccountProfilePage
