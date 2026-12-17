import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext, useRevalidator } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import ActionToast from '@/components/ActionToast'
import { useActionToast } from '@/components/useActionToast'
import { useStore } from 'react-redux'
import type { RootState } from '@/app/store'
import Breadcrumb from '@/components/Breadcrumb'
import CartEmptyState from '@/components/CartEmptyState'
import CartOptionsDialog from '@/components/CartOptionsDialog'
import { getCartOptionGroups } from '@/features/cart/cartOptions'
import DishImage from '@/components/DishImage'
import { applyVoucher, clearCart, decreaseQuantity, increaseQuantity, removeFromCart, removeVoucher, updateCartItemOptions } from '@/features/cart/cartSlice'
import { selectCartSummary } from '@/features/cart/cartSummary'
import { selectCatalog } from '@/features/catalog/catalogSlice'
import { selectAuth, selectCurrentUserId, selectIsAuthenticated } from '@/features/auth/authSlice'
import { useReputation } from '@/features/reputation/useReputation'
import { isCartItemTypesValid } from '@/features/reputation/reputationRules'
import '@/styles/cart.scss'
import { useSyncExternalStore } from 'react'
import {
  getPendingVoucherGrants,
  subscribeReputation,
} from '@/features/reputation/reputationStorage'

const cartBreadcrumb = [{ label: 'Giỏ hàng' }]
const priceFormatter = new Intl.NumberFormat('vi-VN')

function formatPrice(price: number) {
  return priceFormatter.format(price) + 'đ'
}

function CartPage() {
  usePageTitle('Giỏ hàng')
  const dispatch = useAppDispatch()
  const appStore = useStore<RootState>()
  const saved = useAppSelector(state => state.cartPersistence.saved)
  const { toast, notify, dismiss } = useActionToast()
  const { lines, totalQuantity, total, discount, grandTotal, voucherCode, appliedVoucher, voucherError, canCheckout } = useAppSelector(selectCartSummary)
  const foodTotal = lines.reduce((sum, line) => sum + (line.lineTotal === null ? 0 : (line.unitPrice - line.optionsTotal) * line.quantity), 0)
  const addonTotal = total - foodTotal
  const { status } = useAppSelector(selectCatalog)
  const auth = useAppSelector(selectAuth)
  const restoring = auth.status === 'idle' || auth.status === 'loading'
  const empty = !restoring && status === 'ready' && lines.length === 0
  const { state: revalidationState, revalidate } = useRevalidator()
  const menuHref = useOutletContext<string>()

  // ── Reputation checks ───────────────────────────────────────────────────────
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const userId = useAppSelector(selectCurrentUserId)
  useSyncExternalStore(
  subscribeReputation,
  () =>
    userId === null
      ? ''
      : JSON.stringify(getPendingVoucherGrants(userId)),
  () => '',
)
  const { banned, tier, maxItemTypes, loading: reputationLoading, error: reputationError, retry: retryReputation } = useReputation(isAuthenticated ? userId : null)
  const reputationReady = !reputationLoading && !reputationError

  // Danh sách productId trong giỏ (mỗi dòng 1 phần tử)
  const cartProductIds = lines.map((l) => l.productId)
  const uniqueItemTypes = new Set(cartProductIds).size
  const itemTypesExceeded = isAuthenticated && !isCartItemTypesValid(cartProductIds, tier)
  const canProceed = canCheckout && reputationReady && !banned && !itemTypesExceeded
  const clearDialog = useRef<HTMLDialogElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const emptyHeading = useRef<HTMLHeadingElement>(null)
  const hadItems = useRef(lines.length > 0)
  const [editing, setEditing] = useState<{ id: string; owner: typeof userId } | null>(null)
  const editingLine = editing && editing.owner === userId ? lines.find(line => (line.itemId ?? line.productId) === editing.id) : undefined
  const [voucherInput, setVoucherInput] = useState('')
  const [voucherTouched, setVoucherTouched] = useState(false)

  useEffect(() => {
    if (hadItems.current && lines.length === 0) emptyHeading.current?.focus()
    hadItems.current = lines.length > 0
  }, [lines.length])

  function openClearDialog() {
    const dialog = clearDialog.current
    if (!dialog) return

    dialog.returnValue = ''
    dialog.showModal()
    cancelButton.current?.focus()
  }

  function handleApplyVoucher() {
    setVoucherTouched(true)
    if (!voucherInput.trim()) return
    dispatch(applyVoucher(voucherInput))
    const result = selectCartSummary(appStore.getState())
    notify(result.appliedVoucher ? { title: "Áp dụng voucher thành công", description: `Giảm ${formatPrice(result.discount)}` } : { title: "Không thể áp dụng voucher", description: result.voucherError ?? "Vui lòng kiểm tra lại mã.", error: true })
  }

  function handleRemoveVoucher() {
    dispatch(removeVoucher())
    notify({ title: "Đã bỏ voucher", description: "Tổng đơn hàng đã được cập nhật." })
    setVoucherInput('')
    setVoucherTouched(false)
  }

  return (
    <section className={`cart-page${empty ? ' empty-cart-page' : ''}`}>
      {editingLine?.product && editingLine.lineTotal !== null && editing && <CartOptionsDialog key={editing.id} productId={editingLine.productId} name={editingLine.product.name} price={editingLine.product.price} quantity={editingLine.quantity} selectedIds={editingLine.selectedOptions.map(option => option.id)} onClose={() => setEditing(null)} onSave={ids => { dispatch(updateCartItemOptions({ itemId: editing.id, selectedOptionIds: ids })); setEditing(null) }} />}
      <ActionToast message={toast} onClose={dismiss} />
      <Breadcrumb items={cartBreadcrumb} />
      <div className="cart-page__header">
        <div>
          <h1>{status === 'ready' && canCheckout ? 'Giỏ hàng của bạn' : 'Giỏ hàng'}</h1>
          {!restoring && status === 'ready' && (
            <p>{(canCheckout || empty) ? `Bạn đang có ${totalQuantity} sản phẩm trong giỏ hàng.` : 'Giỏ hàng có món không còn khả dụng.'}</p>
          )}
        </div>
        {!restoring && status === 'ready' && lines.length > 0 && (
          <button type="button" className="site-button cart-page__clear" onClick={openClearDialog}>Xóa toàn bộ</button>
        )}
      </div>

      {(restoring || status === 'idle') && <p role="status">Đang tải giỏ hàng...</p>}

      {!restoring && status === 'error' && (
        <div className="cart-page__warning" role="alert">
          <p>Không thể tải danh sách sản phẩm.</p>
          <button
            type="button"
            className="site-button"
            onClick={() => void revalidate()}
            disabled={revalidationState === 'loading'}
          >
            Thử lại
          </button>
        </div>
      )}

      {empty && <CartEmptyState variant="cart" menuHref={menuHref} headingRef={emptyHeading} />}

      {!restoring && status === 'ready' && lines.length > 0 && (
        <>
          <div className="cart-page__layout">
            <div className="cart-page__items">
              <h2 className="visually-hidden">Danh sách món ăn</h2>
              <div className="cart-page__list">
              {lines.map(({ itemId, productId, product, quantity, lineTotal, selectedOptions }, index) => {
                const lineId = itemId ?? productId
                const lineLabel = [product?.name, ...selectedOptions.map(({ name }) => name)].join(', ')

                return (
                  <article className="cart-item" key={lineId}>
                    {product && lineTotal !== null ? (
                      <>
                        <DishImage src={product.image} name={product.name} className="cart-item__image" />
                        <div className="cart-item__details">
                          <h3>{product.name}</h3>
                          <p className="cart-item__price">Đơn giá món: {formatPrice(product.price)} / phần</p>
                          {selectedOptions.length > 0 && (
                            <div className="cart-item__options">
                              <p>Topping đã chọn</p>
                              {selectedOptions.map(({ id, name, additionalPrice }) => (
                                <div className="cart-item__option" key={id}>
                                  <span>+ {name}</span>
                                  <span>{additionalPrice > 0 ? `+${formatPrice(additionalPrice)}` : 'Miễn phí'}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {getCartOptionGroups(productId).length > 0 && <button type="button" className="cart-item__edit-options" onClick={() => setEditing({ id: lineId, owner: userId })}>{selectedOptions.length ? 'Chỉnh sửa topping' : 'Thêm topping'}</button>}
                          <div className="cart-item__quantity">
                            <button
                              type="button"
                              aria-label={`Giảm số lượng ${lineLabel}`}
                              disabled={quantity <= 1}
                              onClick={() => { dispatch(decreaseQuantity(lineId)); notify({ title: "Giảm số lượng", description: product?.name ?? "Món không khả dụng" }) }}
                            >
                              −
                            </button>
                            <span aria-live="polite" aria-atomic="true">
                              <span className="visually-hidden">{lineLabel}, số lượng: </span>{quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tăng số lượng ${lineLabel}`}
                              onClick={() => { dispatch(increaseQuantity(lineId)); notify({ title: "Tăng số lượng", description: product?.name ?? "Món không khả dụng" }) }}
                            >
                              +
                            </button>
                          </div>

                        </div>
                      </>
                    ) : (
                      <>
                        <div className="cart-item__unavailable-icon" aria-hidden="true">!</div>
                        <div className="cart-item__details">
                          <h3 className="cart-item__unavailable-title">{product?.name ?? 'Sản phẩm không khả dụng'}</h3>
                          <p>{product ? 'Món này hiện đã tạm hết.' : 'Món này không còn trong thực đơn.'}</p>
                        </div>
                      </>
                    )}
                    <div className="cart-item__actions">
                    <button
                      type="button"
                      className="cart-item__remove"
                      onClick={() => { dispatch(removeFromCart(lineId)); notify({ title: "Đã xóa sản phẩm", description: product?.name ?? "Món không khả dụng" }) }}
                      aria-label={product ? `Xóa ${lineLabel} khỏi giỏ hàng` : `Xóa món không khả dụng ở dòng ${index + 1}`}
                    >
                      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" /></svg>
                      Xóa
                    </button>
                    {lineTotal !== null && <div className="cart-item__total"><span>Thành tiền</span><strong>{formatPrice(lineTotal)}</strong></div>}
                    </div>
                  </article>
                )
              })}
              </div>
              <Link to={menuHref} className="site-button cart-page__continue">← Tiếp tục mua hàng</Link>
            </div>

            <aside className="cart-summary" aria-labelledby="cart-summary-title">
              <h2 id="cart-summary-title">Tổng đơn hàng</h2>
              <dl>
                <div><dt>Số lượng sản phẩm</dt><dd>{totalQuantity}</dd></div>
                <div><dt>Tiền món ăn</dt><dd>{formatPrice(foodTotal)}</dd></div>
                <div><dt>Phụ phí</dt><dd>{formatPrice(addonTotal)}</dd></div>
                <div className="cart-summary__subtotal"><dt>Tạm tính</dt><dd>{formatPrice(total)}</dd></div>
              </dl>

              <div className="cart-voucher">
                <p className="cart-voucher__label">Mã voucher</p>
                {appliedVoucher ? (
                  <div className="cart-voucher__applied">
                    <div className="cart-voucher__applied-info">
                      <strong>{appliedVoucher.code}</strong>
                      <span>{appliedVoucher.description}</span>
                    </div>
                    <button
                      type="button"
                      className="site-button cart-voucher__remove"
                      onClick={handleRemoveVoucher}
                      aria-label={`Bỏ voucher ${appliedVoucher.code}`}
                    >
                      Bỏ
                    </button>
                  </div>
                ) : (
                  <>
                    <label htmlFor="cart-voucher-input" className="visually-hidden">Mã voucher</label>
                    <div className="cart-voucher__input-row">
                      <input
                        id="cart-voucher-input"
                        type="text"
                        value={voucherInput}
                        placeholder="Nhập mã voucher"
                        autoComplete="off"
                        onChange={(e) => setVoucherInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleApplyVoucher() } }}
                      />
                      <button
                        type="button"
                        className="site-button"
                        onClick={handleApplyVoucher}
                        disabled={!voucherInput.trim()}
                      >
                        Áp dụng
                      </button>
                    </div>
                    {voucherTouched && voucherCode && voucherError && (
                      <p className="cart-voucher__error" role="alert">{voucherError}</p>
                    )}
                  </>
                )}
              </div>

              <dl>
                <div className="cart-summary__discount"><dt>Giảm giá voucher</dt><dd>{discount > 0 ? '−' : ''}{formatPrice(discount)}</dd></div>
                <div className="cart-summary__total"><dt>Tổng cộng</dt><dd>{formatPrice(grandTotal)}</dd></div>
              </dl>

              {/* Cảnh báo reputation */}
              {reputationLoading && <p role="status">Đang xác nhận điểm uy tín và quyền đặt hàng…</p>}
              {reputationError && <div role="alert"><p>Chưa xác nhận được điểm uy tín. Vui lòng thử lại trước khi thanh toán.</p><button className="site-button" type="button" onClick={retryReputation}>Thử lại</button></div>}
              {isAuthenticated && banned && (
                <div className="cart-page__warning cart-page__warning--banned" role="alert">
                  <strong>⛔ Tài khoản bị tạm khóa mua hàng</strong>
                  <p>Do không nhận hàng khi đang ở hạng Đồng. Quyền mua hàng khôi phục đầu tháng sau.</p>
                </div>
              )}
              {isAuthenticated && !banned && itemTypesExceeded && (
                <div className="cart-page__warning" role="alert">
                  <strong>⚠ Vượt giới hạn loại món</strong>
                  <p>
                    Hạng {tier === 'bronze' ? 'Đồng' : tier === 'silver' ? 'Bạc' : 'Vàng'} chỉ được đặt tối đa{' '}
                    <strong>{maxItemTypes} loại món</strong> trong 1 đơn. Hiện tại bạn đang có{' '}
                    <strong>{uniqueItemTypes} loại</strong>. Hãy bỏ bớt món để tiếp tục.
                  </p>
                </div>
              )}

              {canProceed && (
                <Link to="/checkout" state={{ fromMenu: menuHref }} className="site-button site-button--primary">
                  Tiến hành thanh toán →
                </Link>
              )}
            </aside>
          </div>

          {!canProceed && reputationReady && !banned && !itemTypesExceeded && (
            <div className="cart-page__warning" role="alert">
              <strong>Không thể thanh toán khi còn món không khả dụng.</strong>
              <p>Hãy xóa món không khả dụng để tiếp tục.</p>
            </div>
          )}

          <dialog
            ref={clearDialog}
            className="cart-page__dialog"
            aria-labelledby="clear-cart-title"
            aria-describedby="clear-cart-description"
            onClose={(event) => {
              if (event.currentTarget.returnValue === 'clear') {
                dispatch(clearCart())
                notify({ title: 'Đã xóa toàn bộ giỏ hàng', description: 'Bạn có thể tiếp tục chọn món trong thực đơn.' })
              }
            }}
          >
            <h2 id="clear-cart-title">Xóa toàn bộ giỏ hàng?</h2>
            <p id="clear-cart-description">Tất cả món và tùy chọn đã chọn sẽ được xóa khỏi giỏ hàng.</p>
            <form method="dialog">
              <button ref={cancelButton} type="submit" value="cancel" className="site-button">Hủy</button>
              <button type="submit" value="clear" className="site-button cart-page__danger">Xóa toàn bộ</button>
            </form>
          </dialog>
        </>
      )}
      {!restoring && status === 'ready' && (lines.length > 0 || !saved) && (
        <div className={`cart-save-note${saved ? '' : ' cart-save-note--error'}`} role={saved ? 'status' : 'alert'}>
          <span aria-hidden="true">{saved ? '✓' : '!'}</span>
          <div><strong>{saved ? 'Giỏ hàng đã được lưu' : 'Chưa lưu được giỏ hàng'}</strong>
          <p>{saved ? 'Các món và tùy chọn vẫn còn khi bạn tải lại trang.' : 'Dữ liệu có thể mất khi tải lại.'}</p></div>
        </div>
      )}
    </section>
  )
}

export default CartPage
