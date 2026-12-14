import { useMemo, useState } from 'react'
import { Link, useRevalidator } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import { useMenuHref } from '@/app/useMenuHref'
import { selectCatalog } from '@/features/catalog/catalogSlice'
import { addToCart } from '@/features/cart/cartSlice'
import { useFavorites } from '@/features/favorites/useFavorites'
import ActionToast from '@/components/ActionToast'
import { useActionToast } from '@/components/useActionToast'
import ProductCard from '@/components/ProductCard'
import '@/styles/favorites.scss'
import '@/styles/menu.scss'

// 3 hàng × 3 cột = 9 sản phẩm mỗi trang
const PAGE_SIZE = 9

function FavoritesPage() {
  usePageTitle('Món yêu thích')

  const dispatch = useAppDispatch()
  const menuHref = useMenuHref()
  const { products, categories, status } = useAppSelector(selectCatalog)
  const { revalidate, state: revalidateState } = useRevalidator()
  const { toast, notify, dismiss } = useActionToast()

  const [page, setPage] = useState(1)
  const [addedProduct, setAddedProduct] = useState<{ id: string; count: number } | null>(null)

  const cartItems = useAppSelector((state) => state.cart.items)

  const {
    favoriteIds,
    isFavorite,
    toggleFavorite,
    isAuthenticated,
    authLoading,
  } = useFavorites()

  const favoriteProducts = useMemo(
    () => products.filter((p) => favoriteIds.includes(p.id)),
    [products, favoriteIds],
  )

  const categoryNamesById = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat.name])),
    [categories],
  )

  const totalPages = Math.max(1, Math.ceil(favoriteProducts.length / PAGE_SIZE))
  // Clamp page khi danh sách thu ngắn (ví dụ bỏ yêu thích hết trang cuối)
  const safePage = Math.min(page, totalPages)

  const pagedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return favoriteProducts.slice(start, start + PAGE_SIZE)
  }, [favoriteProducts, safePage])

  function goToPage(p: number) {
    setPage(p)
    // Scroll lên đầu vùng nội dung
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleAddToCart(productId: string) {
    dispatch(addToCart(productId))
    const previousQty = cartItems.reduce(
      (sum, item) => item.productId === productId ? sum + item.quantity : sum,
      0,
    )
    const newCount = previousQty + 1
    setAddedProduct({ id: productId, count: newCount })
    const product = products.find((p) => p.id === productId)
    notify({
      title: 'Đã thêm vào giỏ',
      description: product
        ? `${product.name} · ${newCount} phần trong giỏ.`
        : 'Món ăn đã được thêm vào giỏ hàng.',
    })
  }

  function handleToggleFavorite(productId: string) {
    const wasFavorite = isFavorite(productId)
    toggleFavorite(productId)
    const product = products.find((p) => p.id === productId)
    if (wasFavorite) {
      notify({
        title: 'Đã bỏ yêu thích',
        description: product
          ? `${product.name} đã được xóa khỏi danh sách.`
          : 'Món ăn đã được xóa khỏi danh sách yêu thích.',
      })
    }
  }

  // ── Loading / unauthenticated states ────────────────────────────────────
  if (authLoading) {
    return (
      <div className="favorites-page favorites-page--standalone">
        <p role="status">Đang kiểm tra tài khoản...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="favorites-page favorites-page--standalone">
        <div className="favorites-empty">
          <span className="favorites-empty__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
            </svg>
          </span>
          <h2>Bạn chưa đăng nhập</h2>
          <p>Vui lòng đăng nhập để xem danh sách yêu thích.</p>
          <Link to="/login?returnTo=%2Ffavorites" className="site-button site-button--primary">
            Đăng nhập
          </Link>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="favorites-page favorites-page--standalone">
        <div className="favorites-empty">
          <h2>Không thể tải danh sách món ăn</h2>
          <p>Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại.</p>
          <button
            type="button"
            className="site-button"
            disabled={revalidateState === 'loading'}
            onClick={() => void revalidate()}
          >
            {revalidateState === 'loading' ? 'Đang tải lại...' : 'Thử lại'}
          </button>
        </div>
      </div>
    )
  }

  if (status === 'idle' || revalidateState === 'loading') {
    return (
      <div className="favorites-page favorites-page--standalone">
        <p role="status">Đang tải danh sách món ăn...</p>
      </div>
    )
  }

  // ── Empty favorites ──────────────────────────────────────────────────────
  if (favoriteProducts.length === 0) {
    return (
      <div className="favorites-page favorites-page--standalone">
        <div className="favorites-empty">
          <span className="favorites-empty__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
            </svg>
          </span>
          <h2>Chưa có món yêu thích</h2>
          <p>Hãy khám phá thực đơn và lưu lại những món ăn mà bạn yêu thích.</p>
          <Link to={menuHref} className="favorites-empty__cta site-button site-button--primary">
            Xem thực đơn
          </Link>
        </div>
      </div>
    )
  }

  // ── Has favorites ────────────────────────────────────────────────────────
  return (
    <div className="favorites-page">
      {/* Toolbar: title + count bên trái, nút CTA bên phải */}
      <div className="favorites-page__toolbar">
        <div>
          <h2 className="favorites-page__section-title">Món ăn yêu thích</h2>
          <p className="favorites-page__count">{favoriteProducts.length} sản phẩm đã lưu</p>
        </div>
        <Link to={menuHref} className="site-button favorites-page__menu-link">
          Tiếp tục xem thực đơn →
        </Link>
      </div>

      {/* Grid sản phẩm */}
      <div className="favorites-page__grid">
        {pagedProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            variant="related"
            categoryName={categoryNamesById.get(product.categoryId ?? '') ?? product.category}
            menuHref={menuHref}
            onAddToCart={handleAddToCart}
            isFavorite={isFavorite(product.id)}
            onToggleFavorite={authLoading ? undefined : handleToggleFavorite}
            statusMessage={
              addedProduct?.id === product.id
                ? `Đã thêm · ${addedProduct.count} phần trong giỏ.`
                : undefined
            }
          />
        ))}
      </div>

      {/* Phân trang — tái dùng class menu-pagination */}
      {totalPages > 1 && (
        <div className="menu-pagination">
          <p className="menu-pagination__info">
            Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, favoriteProducts.length)} / {favoriteProducts.length} món
          </p>

          <nav aria-label="Phân trang yêu thích">
            <ul className="menu-pagination__pages">
              <li>
                <button
                  type="button"
                  className="menu-pagination__btn"
                  onClick={() => goToPage(safePage - 1)}
                  disabled={safePage === 1}
                  aria-label="Trang trước"
                >
                  ‹
                </button>
              </li>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    className={`menu-pagination__btn${p === safePage ? ' is-active' : ''}`}
                    onClick={() => goToPage(p)}
                    aria-current={p === safePage ? 'page' : undefined}
                  >
                    {p}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="menu-pagination__btn"
                  onClick={() => goToPage(safePage + 1)}
                  disabled={safePage === totalPages}
                  aria-label="Trang sau"
                >
                  ›
                </button>
              </li>
            </ul>
          </nav>

          {/* Placeholder để giữ layout 3 cột của flex justify-content:space-between */}
          <div aria-hidden="true" />
        </div>
      )}

      <ActionToast message={toast} onClose={dismiss} />
    </div>
  )
}

export default FavoritesPage
