import type { Ref } from 'react'
import { Link } from 'react-router'
import '@/styles/cart-empty-state.scss'

export default function CartEmptyState({ variant, menuHref, headingRef }: {
  variant: 'cart' | 'checkout'
  menuHref: string
  headingRef?: Ref<HTMLHeadingElement>
}) {
  const cart = variant === 'cart'
  return (
    <section className="cart-empty-state" aria-labelledby="cart-empty-state-title">
      <div className="cart-empty-state__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8h16l1 13H3L4 8Z" />
          <path d="M8 10V6a4 4 0 0 1 8 0v4" />
        </svg>
      </div>
      <h2 id="cart-empty-state-title" ref={headingRef} tabIndex={-1}>{cart ? 'Giỏ hàng của bạn đang trống.' : 'Chưa có sản phẩm để thanh toán'}</h2>
      <p>{cart ? 'Hãy khám phá thực đơn và chọn món ăn bạn yêu thích.' : 'Giỏ hàng của bạn đang trống. Hãy chọn món từ thực đơn trước khi đặt hàng.'}</p>
      <Link to={menuHref} className="cart-empty-state__cta">{cart ? 'Tiếp tục mua hàng' : 'Xem thực đơn'} <span aria-hidden="true">→</span></Link>
    </section>
  )
}
