import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useOutletContext } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { store } from '@/app/store'
import { usePageTitle } from '@/app/usePageTitle'
import { selectAuth, selectCurrentUserId, restoreSession } from '@/features/auth/authSlice'
import { buildLoginHref } from '@/features/auth/loginForm'
import { confirmOnlinePayment } from '@/features/checkout/onlinePayment'
import type { OnlinePaymentDraft } from '@/features/checkout/onlinePaymentSlice'
import Breadcrumb from '@/components/Breadcrumb'
import demoQr from '@/assets/payment/demo-qr.png'
import '@/styles/online-payment.scss'

const money = (amount: number) => new Intl.NumberFormat('vi-VN').format(amount) + 'đ'

export default function OnlinePaymentPage() {
  const auth = useAppSelector(selectAuth)
  const draft = useAppSelector(state => state.onlinePayment.draft)
  const dispatch = useAppDispatch()
  const menuHref = useOutletContext<string>()
  usePageTitle('Thanh toán online')
  if (auth.status === 'idle' || auth.status === 'loading') {
    return <section className="page-note"><p role="status">Đang kiểm tra phiên đăng nhập…</p></section>
  }
  if (auth.tokens && !auth.user) return <section className="page-note">
    <h1>Chưa thể xác nhận tài khoản</h1>
    <p role="alert">{auth.error?.message ?? 'Vui lòng đăng nhập lại.'}</p>
    <button type="button" className="site-button" onClick={() => void dispatch(restoreSession())}>Thử lại</button>{' '}
    <Link to={buildLoginHref('/checkout/payment')} state={{ fromMenu: menuHref }}>Đăng nhập lại</Link>
  </section>
  if (auth.status !== 'authenticated' || !auth.user) return <Navigate to={buildLoginHref('/checkout/payment')} replace state={{ fromMenu: menuHref }} />
  if (!draft || draft.order.userId !== auth.user.id) return <Navigate to="/checkout" replace state={{ fromMenu: menuHref }} />
  return <PaymentView key={draft.order.orderId} draft={draft} menuHref={menuHref} />
}

function PaymentView({ draft, menuHref }: { draft: OnlinePaymentDraft; menuHref: string }) {
  const navigate = useNavigate()
  const heading = useRef<HTMLHeadingElement>(null)
  const locked = useRef(false)
  const mounted = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    mounted.current = true
    heading.current?.focus()
    return () => { mounted.current = false }
  }, [])

  async function confirm() {
    if (locked.current || draft.reviewRequired) return
    locked.current = true
    setBusy(true)
    setError('')
    try {
      const order = await confirmOnlinePayment(draft)
      if (mounted.current && selectCurrentUserId(store.getState()) === order.userId) {
        navigate(`/checkout?${new URLSearchParams({ orderId: order.orderId })}`, { replace: true, state: { fromMenu: menuHref } })
      }
    } catch (cause) {
      if (mounted.current) setError(cause instanceof Error ? cause.message : 'Chưa xác nhận được đơn hàng. Giỏ hàng vẫn được giữ.')
    } finally {
      locked.current = false
      if (mounted.current) setBusy(false)
    }
  }

  const { order } = draft
  return (
    <section className="online-payment">
      <div className="online-payment__container">
        <Breadcrumb items={[{ label: 'Giỏ hàng', to: '/cart' }, { label: 'Thanh toán', to: '/checkout' }, { label: 'Thanh toán online' }]} />
        <div className="online-payment__content">
          <h1 ref={heading} tabIndex={-1}>Thanh toán online</h1>
          <p className="online-payment__subtitle">Quét mã QR và xác nhận thanh toán để hoàn tất đặt món.</p>
          <div className="online-payment__grid" aria-busy={busy}>
            <section className="online-payment__panel online-payment__qr">
              <h2>Quét mã QR</h2>
              <p className="online-payment__status" role="status"><span aria-hidden="true" />{busy ? 'Đang xác nhận thanh toán' : draft.submittedAt ? 'Chờ đối soát thanh toán' : 'Chờ xác nhận thanh toán'}</p>
              <div className="online-payment__qr-frame"><img src={demoQr} alt="Mã QR minh họa LunchGo, không dùng chuyển tiền thật" width={224} height={224} /></div>
              <p className="online-payment__muted">Mã QR minh họa · Không chuyển tiền thật</p>
              <div className="online-payment__amount"><span>Số tiền cần thanh toán</span><strong>{money(order.total)}</strong></div>
            </section>
            <section className="online-payment__panel">
              <h2>Thông tin thanh toán</h2>
              <dl className="online-payment__details">
                <div><dt>Mã tham chiếu</dt><dd>{order.paymentReference}</dd></div>
                <div><dt>Đơn vị nhận</dt><dd>LunchGo (demo)</dd></div>
                <div><dt>Hình thức nhận món</dt><dd>{order.fulfillmentType === 'pickup' ? 'Nhận tại quầy' : 'Giao tận nơi'}</dd></div>
                <div><dt>Số tiền thanh toán</dt><dd className="online-payment__total">{money(order.total)}</dd></div>
              </dl>
              <h3>Hướng dẫn thanh toán</h3>
              <ol className="online-payment__steps">
                <li>Quan sát mã QR minh họa.</li>
                <li>Kiểm tra số tiền và thông tin đơn hàng.</li>
                <li>Nhấn nút xác nhận để hoàn tất giao dịch mô phỏng.</li>
              </ol>
              {(error || draft.reviewRequired) && <p className="online-payment__error" role="alert">{error || 'Thông tin đơn đã thay đổi. Vui lòng quay lại thanh toán để kiểm tra.'}</p>}
              <div className="online-payment__actions">
                <button className="online-payment__confirm" type="button" disabled={busy || draft.reviewRequired} onClick={() => void confirm()}>
                  {busy ? 'Đang xác nhận…' : 'Xác nhận đã thanh toán'}
                </button>
                <button className="online-payment__back" type="button" disabled={busy} onClick={() => navigate('/checkout', { state: { fromMenu: menuHref } })}>← Quay lại thanh toán</button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </section>
  )
}
