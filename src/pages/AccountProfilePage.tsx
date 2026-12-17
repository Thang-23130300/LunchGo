import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { fetchUserProfile, selectProfileError, selectProfileStatus, updateAccountProfile } from '@/features/auth/authSlice'
import { applyProfileExtras, getAccountContact, saveProfileExtras, validateProfileExtras, type ProfileExtras, type ProfileFieldErrors } from '@/features/account/accountProfile'
import { useReputation } from '@/features/reputation/useReputation'
import { INITIAL_SCORE, MIN_SCORE, MAX_SCORE } from '@/features/reputation/reputationRules'
import type { ReputationTier, ReputationEvent } from '@/models/reputation'
import type { AccountContext } from '@/components/layouts/AccountLayout'

const TIER_LABEL: Record<ReputationTier, string> = { bronze: 'Đồng', silver: 'Bạc', gold: 'Vàng', diamond: 'Kim cương' }
const EVENT_LABEL: Record<ReputationEvent['type'], string> = {
  order_completed: 'Hoàn thành đơn hàng — khôi phục điểm', order_cancelled: 'Hủy đơn hàng',
  no_pickup: 'Không nhận món', repeat_violation: 'Tái vi phạm',
}
const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

function getAppliedHistory(source: ReputationEvent[]) {
  let runningScore = INITIAL_SCORE
  const events: (ReputationEvent & { appliedDelta: number })[] = []
  // Legacy events keep the nominal delta. Preserve their application order
  // when calculating the displayed change after the existing score cap.
  for (const event of [...source].reverse()) {
    const nextScore = Math.min(MAX_SCORE, Math.max(MIN_SCORE, runningScore + event.delta))
    events.push({ ...event, appliedDelta: nextScore - runningScore })
    runningScore = nextScore
  }
  return events.sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
}

function ReputationSection({ userId }: { userId: number }) {
  const rep = useReputation(userId)
  const [helpOpen, setHelpOpen] = useState(false)
  const helpRef = useRef<HTMLDivElement>(null)
  const helpButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!helpOpen) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !helpRef.current?.contains(event.target)) setHelpOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') { setHelpOpen(false); helpButton.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [helpOpen])
  const events = getAppliedHistory(rep.record?.events ?? [])
  const banMonth = rep.record?.bannedOnMonth
  const banEnd = banMonth && /^\d{4}-\d{2}$/.test(banMonth)
    ? new Date(Number(banMonth.slice(0, 4)), Number(banMonth.slice(5, 7)), 1).toLocaleDateString('vi-VN') : null
  if (rep.loading || rep.error) return <section className="account-card account-reputation"><h2>Điểm uy tín</h2>{rep.loading ? <p role="status">Đang xác nhận điểm uy tín…</p> : <div role="alert"><p>Chưa xác nhận được điểm uy tín.</p><button className="site-button" type="button" onClick={rep.retry}>Thử lại</button></div>}</section>
  return (
    <section className="account-card account-reputation" aria-labelledby="reputation-title">
      <div className="account-card__heading">
        <div><h2 id="reputation-title">Điểm uy tín</h2><p>Theo dõi điểm uy tín của tài khoản khi đặt món tại LunchGo.</p></div>
        <div className="reputation-help" ref={helpRef}>
          <button ref={helpButton} className="reputation-help__button" type="button" aria-label="Giải thích điểm uy tín"
            aria-expanded={helpOpen} aria-controls="reputation-help-content" onClick={() => setHelpOpen(!helpOpen)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 3v1" /></svg>
          </button>
          {helpOpen && <div className="reputation-help__popover" id="reputation-help-content" role="region" aria-label="Quy định điểm uy tín">
            <div className="reputation-help__heading"><strong>Điểm uy tín hoạt động thế nào?</strong><button type="button" aria-label="Đóng giải thích" onClick={() => { setHelpOpen(false); helpButton.current?.focus() }}>×</button></div>
            <p>Điểm khởi tạo là 100, trong phạm vi 0–100. Đây không phải tiền thưởng hay tiền giảm giá.</p>
            <p>Hoàn thành đơn: khôi phục 5/10/15/20 điểm theo giá trị dưới 100.000đ / dưới 300.000đ / dưới 500.000đ / từ 500.000đ.</p>
            <p>Theo quy tắc hiện tại, hủy đơn trừ 5/10/15 điểm; không nhận món trừ 15/20/30 điểm theo số lần trong 30 ngày. Mức thực tế được giới hạn trong phạm vi 0–100.</p>
            <p>Đồng (0–39): 2 loại món; Bạc (40–59): 4; Vàng (60–79): 6; Kim cương (80–100): không giới hạn số loại món mỗi đơn.</p>
            <p>Không nhận món khi ở hạng Đồng sẽ khóa mua đến đầu tháng tiếp theo. Pickup vẫn giới hạn riêng 20 phần FOOD mỗi khung giờ, mỗi ngày.</p>
          </div>}
        </div>
      </div>
      {rep.banned && <div className="reputation-banned-notice" role="alert"><strong>Tài khoản đang tạm khóa mua hàng</strong><p>{banEnd ? `Quyền mua hàng được khôi phục từ ${banEnd}.` : 'Thời hạn khôi phục chưa có trong dữ liệu tài khoản.'}</p></div>}
      <div className="reputation-summary">
        <span className="reputation-summary__icon" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Z" /><path d="m8 12 3 3 5-6" /></svg></span>
        <div className="reputation-score-block"><strong>{rep.score}</strong><span>điểm</span></div>
        <div className="reputation-summary__tier"><h3>Hạng {TIER_LABEL[rep.tier]}</h3><p>{rep.maxItemTypes === null ? 'Không giới hạn số loại món mỗi đơn.' : `Tối đa ${rep.maxItemTypes} loại món mỗi đơn.`}<br />Vẫn áp dụng điều kiện đặt món và sức chứa Pickup.</p></div>
      </div>
      <div className="reputation-history__heading"><h3>Lịch sử thay đổi điểm</h3><span>{events.length} lượt thay đổi</span></div>
      {events.length === 0 ? <p className="reputation-history-empty">Chưa có thay đổi điểm uy tín.</p> : <ul className="reputation-history">
        {events.map((event) => <li key={`${event.orderId}-${event.type}`} className={`reputation-history__item${event.delta < 0 ? ' reputation-history__item--negative' : ''}`}>
          <div><strong>{EVENT_LABEL[event.type]}</strong><p><time dateTime={event.appliedAt}>{new Date(event.appliedAt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time> · <Link to={`/account/orders/${encodeURIComponent(event.orderId)}`}>Đơn #{event.orderId}</Link> · {money.format(event.orderTotal)}</p></div>
          <span className="reputation-history__delta">{event.appliedDelta >= 0 ? '+' : ''}{event.appliedDelta} điểm</span>
        </li>)}
      </ul>}
    </section>
  )
}

function ProfileDetails({ user }: AccountContext) {
  const dispatch = useAppDispatch()
  const [saved, setSaved] = useState<ProfileExtras>(() => ({ ...getAccountContact(user), fullName: `${user.firstName} ${user.lastName}`.trim(), email: user.email }))
  const [values, setValues] = useState(saved)
  const [editing, setEditing] = useState(false)
  const [errors, setErrors] = useState<ProfileFieldErrors>({})
  const [result, setResult] = useState<'saved' | 'failed' | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(false)
  useEffect(() => {
    if (editing) formRef.current?.querySelector<HTMLInputElement>('input[name="fullName"]')?.focus()
    else if (wasEditing.current) editButton.current?.focus()
    wasEditing.current = editing
  }, [editing])
  useEffect(() => {
    if (result !== 'saved') return
    const timer = window.setTimeout(() => setResult(null), 5000)
    return () => window.clearTimeout(timer)
  }, [result])
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const validation = validateProfileExtras(values)
    setErrors(validation)
    setResult(null)
    const firstInvalid = Array.from(event.currentTarget.elements).find((input) =>
      input instanceof HTMLInputElement && validation[input.name as keyof ProfileExtras],
    )
    if (firstInvalid instanceof HTMLInputElement) { firstInvalid.focus(); return }
    const next = { phone: values.phone.trim(), address: values.address.trim(), fullName: values.fullName?.trim(), email: values.email?.trim() }
    if (!saveProfileExtras(user.id, next)) { setResult('failed'); return }
    setSaved(next); setValues(next); setEditing(false); setResult('saved')
    dispatch(updateAccountProfile(applyProfileExtras(user)))
  }
  function change(field: keyof ProfileExtras, value: string) {
    setValues((current) => ({ ...current, [field]: value })); setErrors((current) => ({ ...current, [field]: undefined })); setResult(null)
  }
  return <>
    <section className="account-card account-profile" aria-labelledby="profile-title">
      <div className="account-card__heading"><div><h2 id="profile-title">Thông tin cá nhân</h2><p>Xem và cập nhật thông tin liên hệ của bạn.</p></div>
        {!editing && <button ref={editButton} className="site-button" type="button" onClick={() => { setEditing(true); setResult(null) }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m15 4 5 5M4 16 16 4a3.5 3.5 0 0 1 5 5L9 21H3l1-5ZM3 21h18" /></svg>Chỉnh sửa hồ sơ</button>}
      </div>
      <form ref={formRef} className="account-form" aria-label="Thông tin cá nhân" noValidate onSubmit={save}>
        <div className="account-form__grid">
          <div className="account-form__field"><label htmlFor="account-fullName">Họ và tên</label><input id="account-fullName" name="fullName" autoComplete="name" required readOnly={!editing} value={values.fullName ?? ''} aria-invalid={!!errors.fullName || undefined} aria-describedby={errors.fullName ? 'account-fullName-error' : undefined} onChange={(event) => change('fullName', event.target.value)} />{errors.fullName && <p className="account-form__error" id="account-fullName-error">{errors.fullName}</p>}</div>
          <div className="account-form__field"><label htmlFor="account-email">Email</label><input id="account-email" name="email" type="email" autoComplete="email" required readOnly={!editing} value={values.email ?? ''} aria-invalid={!!errors.email || undefined} aria-describedby={errors.email ? 'account-email-error' : undefined} onChange={(event) => change('email', event.target.value)} />{errors.email && <p className="account-form__error" id="account-email-error">{errors.email}</p>}</div>
          <div className="account-form__field"><label htmlFor="account-phone">Số điện thoại</label><input id="account-phone" name="phone" type="tel" autoComplete="tel" readOnly={!editing} value={values.phone} aria-invalid={!!errors.phone || undefined} aria-describedby={errors.phone ? 'account-phone-error' : undefined} onChange={(event) => change('phone', event.target.value)} />{errors.phone && <p className="account-form__error" id="account-phone-error">{errors.phone}</p>}</div>
          <div className="account-form__field account-form__field--wide"><label htmlFor="account-address">Địa chỉ giao hàng (không bắt buộc)</label><input id="account-address" name="address" autoComplete="street-address" readOnly={!editing} value={values.address} placeholder="Chưa cập nhật" aria-invalid={!!errors.address || undefined} aria-describedby={errors.address ? 'account-address-error account-address-hint' : 'account-address-hint'} onChange={(event) => change('address', event.target.value)} /><p className="account-form__hint" id="account-address-hint">Thông tin dùng để gợi ý khi chọn giao tận nơi.</p>{errors.address && <p className="account-form__error" id="account-address-error">{errors.address}</p>}</div>
        </div>
        {editing && <div className="account-form__actions"><button className="site-button" type="button" onClick={() => { setValues(saved); setErrors({}); setEditing(false); setResult(null) }}>Hủy</button><button className="site-button site-button--primary" type="submit">Lưu thay đổi</button></div>}
        {result === 'failed' && <p className="account-form__error" role="alert">Không thể lưu thông tin trên thiết bị này. Vui lòng thử lại.</p>}
      </form>
    </section>
    {result === 'saved' && <div className="account-toast" role="status">Đã lưu thông tin cá nhân.</div>}
    <ReputationSection userId={user.id} />
  </>
}

function AccountProfilePage() {
  const context = useOutletContext<AccountContext>()
  const dispatch = useAppDispatch()
  const status = useAppSelector(selectProfileStatus)
  const error = useAppSelector(selectProfileError)
  useEffect(() => { if (status === 'idle') void dispatch(fetchUserProfile()) }, [dispatch, status])
  if (status === 'idle' || status === 'loading') return <div className="account-card" aria-busy="true"><p role="status">Đang tải hồ sơ tài khoản…</p></div>
  if (status === 'error') return <div className="account-card"><p role="alert">{error?.message ?? 'Không thể tải hồ sơ tài khoản.'}</p><button className="site-button" type="button" onClick={() => void dispatch(fetchUserProfile())}>Thử lại hồ sơ</button></div>
  return <ProfileDetails key={context.user.id} {...context} />
}

export default AccountProfilePage
