import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext, useRevalidator } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import ProductCard from '@/components/ProductCard'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/app/store'
import { addToCart } from '@/features/cart/cartSlice'
import { selectCartReady } from '@/features/auth/authSlice'
import { optionGroups } from '@/data/optionGroups'
import { getCustomizationProductId } from '@/data/customizationProductMap'
import { selectCatalog } from '@/features/catalog/catalogSlice'
import DishImage from '@/components/DishImage'
import categoryIcon0 from '@/assets/categories/com.svg'
import categoryIcon1 from '@/assets/categories/mon-nuoc-pho.svg'
import categoryIcon2 from '@/assets/categories/banh-mi.svg'
import categoryIcon3 from '@/assets/categories/mon-cuon.svg'
import categoryIcon4 from '@/assets/categories/banh.svg'
import categoryIcon5 from '@/assets/categories/chao.svg'
import categoryIcon6 from '@/assets/categories/salad.svg'
import categoryIcon7 from '@/assets/categories/do-uong.svg'
import benefitIcon0 from '@/assets/benefits/cua-hang-tai-toa-nha.svg'
import benefitIcon1 from '@/assets/benefits/nhan-tai-quay.svg'
import benefitIcon2 from '@/assets/benefits/giao-tan-noi.svg'
import '@/styles/home.scss'
import { useFavorites } from '@/features/favorites/useFavorites'

const homeCategories = [
  { key: 'Com', label: 'Cơm', sources: ['Com'], icon: categoryIcon0 },
  { key: 'MonNuoc', label: 'Món nước', sources: ['Bun', 'PhoHuTieu', 'Mi'], icon: categoryIcon1 },
  { key: 'BanhMi', label: 'Bánh mì', sources: ['BanhMi'], icon: categoryIcon2 },
  { key: 'Cuon', label: 'Món cuốn', sources: ['Cuon'], icon: categoryIcon3 },
  { key: 'Banh', label: 'Bánh', sources: ['Banh'], icon: categoryIcon4 },
  { key: 'Chao', label: 'Cháo', sources: ['Chao'], icon: categoryIcon5 },
  { key: 'Salad', label: 'Salad', sources: ['Salad'], icon: categoryIcon6 },
  { key: 'DoUong', label: 'Đồ uống', sources: ['DoUong'], icon: categoryIcon7 },
]

const benefits = [
  { icon: benefitIcon0, title: 'Cửa hàng tại tòa nhà', description: 'Dành cho nhân viên và khách bên ngoài' },
  { icon: benefitIcon1, title: 'Nhận tại quầy', description: 'Đặt trước, chọn ngày và khung giờ nhận' },
  { icon: benefitIcon2, title: 'Giao tận nơi', description: 'Giao theo địa chỉ, thanh toán COD' },
]

const orderSteps = [
  { title: 'Chọn món cho bữa trưa', description: 'Khám phá thực đơn và chọn món cho bạn, đồng nghiệp hoặc người thân.' },
  { title: 'Chọn cách nhận món', description: 'Đặt trước theo ngày và khung giờ để nhận tại quầy, hoặc cung cấp địa chỉ để giao tận nơi.' },
  { title: 'Nhận món và thanh toán', description: 'Đến quầy theo lịch hẹn và thanh toán tại quầy, hoặc nhận món tại địa chỉ đã cung cấp và thanh toán COD.' },
]

function HomePage() {
  usePageTitle()
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const cartReady = useAppSelector(selectCartReady)
  const { isFavorite, toggleFavorite, authLoading } = useFavorites()
  const { products, status, categories, categoriesStatus } = useAppSelector(selectCatalog)
  const { state: revalidationState, revalidate } = useRevalidator()
  const { hash, key } = useLocation()
  const menuHref = useOutletContext<string>()
  const cartItems = useAppSelector((state) => state.cart.items)

  const [addedProduct, setAddedProduct] = useState<{
    id: string
    count: number
  } | null>(null)

  const categoryNamesById = new Map(
    categories.map((category) => [category.id, category.name]),
  )

  function handleAddToCart(productId: string) {
    const product = products.find((item) => item.id === productId)
    if (!product?.isAvailable || !cartReady) return

    const requiresOptions = optionGroups.some(
      (group) => group.productId === getCustomizationProductId(productId) &&
        (group.isRequired || group.minSelection > 0),
    )
    if (requiresOptions) {
      navigate(`/product/${encodeURIComponent(productId)}`, { state: { fromMenu: menuHref } })
      return
    }

    const previousQuantity = cartItems
      .filter((item) => item.productId === productId)
      .reduce((total, item) => total + item.quantity, 0)

    dispatch(addToCart(productId))

    setAddedProduct({
      id: productId,
      count: previousQuantity + 1,
    })
  }

  const featuredProducts = products.filter((product) => product.isFeatured && product.isAvailable).slice(0, 4)

  const hotProducts = products.filter((product) => product.isHot && product.isAvailable).slice(0, 4)
  const newProducts = products.filter((product) => product.isNew && product.isAvailable).slice(0, 4)

  useEffect(() => {
    if (hash === '#cach-dat-mon' || hash === '#mon-goi-y' || hash === '#mon-de-xuat') {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    }
  }, [hash, key])

  return (
    <div className="home-page">
      <div className="site-container">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero__copy">
            <p className="home-eyebrow home-hero__eyebrow">Cửa hàng đồ ăn trưa tại tòa nhà văn phòng</p>
            <h1 id="home-title">Bữa trưa ngon,<br /><span>chọn cách nhận.</span></h1>
            <p className="home-hero__description">
              LunchGo là cửa hàng đồ ăn trưa tại tòa nhà văn phòng, phục vụ nhân viên và khách hàng bên ngoài. Đặt trước để nhận tại quầy theo khung giờ hoặc chọn giao tận nơi theo địa chỉ của bạn.
            </p>
            <div className="home-hero__actions">
              <Link className="home-button home-button--primary" to="/menu">
                Chọn món cho bữa trưa 
              </Link>
              <Link className="home-button" to="#cach-dat-mon" state={{ fromMenu: menuHref }}>
                Cách đặt món
              </Link>
            </div>
            <p className="home-hero__fact">
              {status === 'ready' && `${products.length} món trong thực đơn · `}Nhận tại quầy · Giao tận nơi
            </p>
          </div>
          <div className="home-hero__art">
            {featuredProducts.length > 0 ? (
              <div className="home-hero__collage" data-count={featuredProducts.length}>
                {featuredProducts.map((product) => (
                  <Link key={product.id} className="home-hero__tile" to={`/product/${encodeURIComponent(product.id)}`} state={{ fromMenu: menuHref }} aria-label={product.name}>
                    <DishImage src={product.image} name={product.name} className="home-hero__dish" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="home-hero__empty" role="status">{status === 'idle' ? 'Đang tải món nổi bật...' : 'Khám phá thực đơn LunchGo'}</div>
            )}
          </div>
        </section>

        <ul className="home-benefits">
          {benefits.map(({ icon, title, description }) => (
            <li key={title}>
              <span className="home-benefits__icon" aria-hidden="true"><img src={icon} alt="" width="26" height="26" /></span>
              <div><strong>{title}</strong><p>{description}</p></div>
            </li>
          ))}
        </ul>

        <section className="home-discover" aria-labelledby="home-discover-title">
          <p className="home-eyebrow">Khám phá danh mục</p>
          <h2 id="home-discover-title">Hôm nay bạn muốn ăn gì?</h2>
          <p className="home-section-description">Chọn món quen, đổi vị mỗi ngày dù bạn ở văn phòng hay bên ngoài.</p>
          {categoriesStatus === 'idle' && <p role="status">Đang tải danh mục...</p>}
          {categoriesStatus === 'error' && (
            <div className="home-data-error">
              <p role="alert">Không thể tải danh mục.</p>
              <button className="home-button" type="button" disabled={revalidationState === 'loading'} onClick={() => void revalidate()}>
                {revalidationState === 'loading' ? 'Đang tải lại...' : 'Thử lại danh mục'}
              </button>
            </div>
          )}
          {revalidationState === 'loading' && categoriesStatus === 'error' && <p role="status">Đang tải lại danh mục...</p>}
          {categoriesStatus === 'ready' && categories.length === 0 && <p role="status">Hiện chưa có danh mục.</p>}
          {categoriesStatus === 'ready' && categories.length > 0 && (
            <ul className="home-grid home-categories">
              {homeCategories.filter((group) => categories.some((category) => group.sources.includes(category.name))).map((category) => (
                <li key={category.key}>

                  <Link
                    className="home-category"
                    to={`/menu?${new URLSearchParams({
                      category: category.key,
                    })}`}
                  >
                    <img className="home-category__icon" src={category.icon} alt="" width="56" height="56" />
                    <span>{category.label}</span>
                  </Link>

                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="home-featured" id="mon-goi-y" aria-labelledby="home-featured-title">
          <p className="home-eyebrow">Gợi ý cho bữa trưa</p>
          <div className="home-featured__heading">
            <div>
              <h2 id="home-featured-title">Sản phẩm tiêu biểu</h2>
              <p className="home-section-description">Những món bán chạy có sẵn trong thực đơn LunchGo.</p>
            </div>
            <Link className="home-text-link" to="/menu">Xem tất cả món <span aria-hidden="true">↗</span></Link>
          </div>
          {status === 'idle' && <p role="status">Đang tải sản phẩm tiêu biểu...</p>}
          {status === 'error' && (
            <div className="home-data-error">
              <p role="alert">Không thể tải sản phẩm tiêu biểu.</p>
              <button className="home-button" type="button" disabled={revalidationState === 'loading'} onClick={() => void revalidate()}>
                {revalidationState === 'loading' ? 'Đang tải lại...' : 'Thử lại sản phẩm'}
              </button>
            </div>
          )}
          {revalidationState === 'loading' && status === 'error' && <p role="status">Đang tải lại sản phẩm tiêu biểu...</p>}
          {status === 'ready' && hotProducts.length === 0 && (
            <p role="status">{products.length === 0 ? 'Thực đơn hiện chưa có món ăn.' : 'Hiện chưa có sản phẩm tiêu biểu.'}</p>
          )}
          {status === 'ready' && hotProducts.length > 0 && (
            <div className="home-grid">

              {hotProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={
                    categoryNamesById.get(product.categoryId ?? '') ??
                    product.category
                  }
                  menuHref={menuHref}
                  onAddToCart={handleAddToCart}
                  isFavorite={isFavorite(product.id)}
                  onToggleFavorite={authLoading ? undefined : toggleFavorite}
                  statusMessage={
                    addedProduct?.id === product.id
                      ? `Đã thêm · ${addedProduct.count} phần trong giỏ.`
                      : undefined
                  }
                />
              ))}

            </div>
          )}
          <Link className="home-button home-featured__more" to="/menu">
            Xem thêm trong thực đơn <span aria-hidden="true">→</span>
          </Link>
        </section>

        <section className="home-featured" id="mon-de-xuat" aria-labelledby="home-recommended-title">
          <p className="home-eyebrow">Ưu đãi món mới</p>
          <div className="home-featured__heading">
            <div>
              <h2 id="home-recommended-title">Sản phẩm đề xuất</h2>
              <p className="home-section-description">Khám phá món mới với ưu đãi giảm 20%.</p>
            </div>
            <Link className="home-text-link" to="/menu">Xem tất cả món <span aria-hidden="true">↗</span></Link>
          </div>
          {status === 'idle' && <p role="status">Đang tải sản phẩm đề xuất...</p>}
          {status === 'error' && (
            <div className="home-data-error">
              <p role="alert">Không thể tải sản phẩm đề xuất.</p>
              <button className="home-button" type="button" disabled={revalidationState === 'loading'} onClick={() => void revalidate()}>
                {revalidationState === 'loading' ? 'Đang tải lại...' : 'Thử lại sản phẩm'}
              </button>
            </div>
          )}
          {revalidationState === 'loading' && status === 'error' && <p role="status">Đang tải lại sản phẩm đề xuất...</p>}
          {status === 'ready' && newProducts.length === 0 && (
            <p role="status">{products.length === 0 ? 'Thực đơn hiện chưa có món ăn.' : 'Hiện chưa có sản phẩm đề xuất.'}</p>
          )}
          {status === 'ready' && newProducts.length > 0 && (
            <div className="home-grid">

              {newProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={
                    categoryNamesById.get(product.categoryId ?? '') ??
                    product.category
                  }
                  menuHref={menuHref}
                  onAddToCart={handleAddToCart}
                  isFavorite={isFavorite(product.id)}
                  onToggleFavorite={authLoading ? undefined : toggleFavorite}
                  statusMessage={
                    addedProduct?.id === product.id
                      ? `Đã thêm · ${addedProduct.count} phần trong giỏ.`
                      : undefined
                  }
                />
              ))}

            </div>
          )}
          <Link className="home-button home-featured__more" to="/menu">
            Xem thêm trong thực đơn <span aria-hidden="true">→</span>
          </Link>
        </section>

        <section className="home-order" id="cach-dat-mon" aria-labelledby="home-order-title">
          <p className="home-eyebrow">Quy trình đặt món</p>
          <h2 id="home-order-title">Một thực đơn, hai cách nhận món</h2>
          <ol className="home-order__steps">
            {orderSteps.map(({ title, description }, index) => (
              <li key={title}>
                <span aria-hidden="true">{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-menu-cta" aria-labelledby="home-menu-cta-title">
          <div>
            <h2 id="home-menu-cta-title">Bữa trưa chủ động, giờ nghỉ trọn vẹn.</h2>
            <p>Chọn món yêu thích, nhận tại quầy theo lịch hẹn hoặc giao đến địa chỉ của bạn.</p>
          </div>
          <Link className="home-button" to="/menu">Đến thực đơn</Link>
        </section>
      </div>
    </div>
  )
}

export default HomePage
