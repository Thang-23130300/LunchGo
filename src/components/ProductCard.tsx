import { Link } from 'react-router'
import DishImage from '@/components/DishImage'
import type { LunchProduct } from '@/models/product'
import { getCategoryLabel } from '@/models/product'
import { useAppSelector } from '@/app/hooks'
import { selectCartReady } from '@/features/auth/authSlice'
import '@/styles/product-card.scss'
import { useReviews } from '@/features/reviews/useReviews'
import { useSoldCount } from '@/features/products/useSoldCount'
import { getProductPricing } from '@/utils/productPricing'

interface ProductCardProps {
  product: LunchProduct
  variant?: 'default' | 'related'
  menuHref?: string
  categoryName?: string
  onAddToCart: (productId: string) => void
  isFavorite?: boolean
  onToggleFavorite?: (productId: string) => void
  rating?: number
  reviewCount?: number
  soldCount?: number
  statusMessage?: string
  showDetailLink?: boolean
}

const priceFormatter = new Intl.NumberFormat('vi-VN')

function ProductCard({
  product,
  variant = 'default',
  menuHref = '/menu',
  categoryName,
  onAddToCart,
  isFavorite = false,
  onToggleFavorite,
  rating: ratingOverride,
  reviewCount: reviewCountOverride,
  soldCount: soldCountOverride,
  statusMessage,
  showDetailLink = false,
}: ProductCardProps) {
  const cartReady = useAppSelector(selectCartReady)
  const reviewSummary = useReviews(
    product.id,
    product.baseRating ?? 0,
    product.baseReviewCount ?? 0
  )

  const rating = ratingOverride ?? reviewSummary.averageRating
  const reviewCount = reviewCountOverride ?? reviewSummary.reviewCount
  const calculatedSoldCount = useSoldCount(product.id, product.baseSoldCount ?? 0)
  const soldCount = soldCountOverride ?? calculatedSoldCount

  const { basePrice, effectivePrice, isDiscounted } = getProductPricing(product)

  // Ưu tiên tag: HẾT HÀNG > NEW > HOT; món bình thường không có tag.
  const tagKind: 'out' | 'new' | 'hot' | null = !product.isAvailable
    ? 'out'
    : product.isNew
      ? 'new'
      : product.isHot
        ? 'hot'
        : null

  return (
    <article className={`product-card${variant === 'related' ? ' product-card--related' : ''}`}>
      <div className="product-card__media">
        <Link
          to={`/product/${encodeURIComponent(product.id)}`}
          state={{ fromMenu: menuHref }}
          aria-label={`Xem chi tiết ${product.name}`}
        >
          <DishImage
            src={product.image}
            name={product.name}
            className={`product-card__image${!product.isAvailable ? ' product-card__image--dimmed' : ''}`}
            loading="lazy"
          />
        </Link>

        {/* Tag: góc trên trái */}
        {tagKind === 'hot' && (
          <span className="product-card__tag product-card__tag--hot" aria-label="Món bán chạy">HOT</span>
        )}
        {tagKind === 'new' && (
          <span className="product-card__tag product-card__tag--new" aria-label="Giảm 20%">
            <span className="product-card__tag-new-label">NEW</span>
            <span className="product-card__tag-new-pct">−20%</span>
          </span>
        )}
        {tagKind === 'out' && (
          <span className="product-card__tag product-card__tag--out" aria-label="Hết hàng">HẾT HÀNG</span>
        )}

        <button
          type="button"
          className={`product-card__favorite${isFavorite ? ' is-active' : ''}`}
          aria-label={isFavorite ? `Bỏ yêu thích ${product.name}` : `Yêu thích ${product.name}`}
          aria-pressed={isFavorite}
          disabled={!onToggleFavorite}
          onClick={() => onToggleFavorite?.(product.id)}
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill={isFavorite ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
          </svg>
        </button>
      </div>

      <div className="product-card__body">
        <Link
          className="product-card__name-link"
          to={`/product/${encodeURIComponent(product.id)}`}
          state={{ fromMenu: menuHref }}
          tabIndex={-1}
          aria-hidden="true"
        >
          <h3 className="product-card__name">
            {product.name}
          </h3>
        </Link>

        <p className="product-card__category">
          {getCategoryLabel(categoryName ?? product.category)}
        </p>

        <p className="product-card__description">
          {product.description ||
            product.ingredients.slice(0, 3).join(' · ') ||
            'Chưa có thông tin nguyên liệu'}
        </p>

        <div className="product-card__stats">
          <span className="product-card__rating">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="#A87921" aria-hidden="true">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            {' '}{reviewCount > 0
              ? rating.toLocaleString('vi-VN', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })
              : '—'}
          </span>
          {variant !== 'related' && <span>({reviewCount} đánh giá)</span>}
          <span className="product-card__sold">Đã bán {soldCount}</span>
        </div>

        <div className="product-card__order">
          <div className="product-card__price-row">
            <p className="product-card__price">
              {priceFormatter.format(effectivePrice)} ₫
            </p>
            {isDiscounted && (
              <p className="product-card__price-original">
                {priceFormatter.format(basePrice)} ₫
              </p>
            )}
          </div>

          <div className="product-card__actions">
            <button
              type="button"
              className="site-button site-button--primary product-card__add-btn"
              disabled={!product.isAvailable || !cartReady}
              onClick={() => onAddToCart(product.id)}
            >
              {!cartReady ? 'Đang xác thực tài khoản…' : product.isAvailable ? '+ Thêm vào giỏ' : 'Tạm hết món'}
            </button>

            {showDetailLink && (
              <Link
                className="site-button"
                to={`/product/${encodeURIComponent(product.id)}`}
                state={{ fromMenu: menuHref }}
                aria-label={`Chi tiết món ${product.name}`}
              >
                Chi tiết →
              </Link>
            )}
          </div>

          {statusMessage && (
            <p className="product-card__status" role="status">
              {statusMessage}
            </p>
          )}
        </div>
      </div>
    </article>
  )
}

export default ProductCard
