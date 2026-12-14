
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router'
import { useAppSelector } from '@/app/hooks'
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectAuthLoading,
} from '@/features/auth/authSlice'
import { useReviews } from '@/features/reviews/useReviews'
import { getReviewableOrders } from '@/features/reviews/reviewQueries'
import { submitReview } from '@/features/reviews/reviewStore'
import { useOrders } from '@/features/orders/useOrders'
import { buildLoginHref } from '@/features/auth/loginForm'
import { getSampleReviews } from '@/data/sampleReviews'
import type { LunchProduct } from '@/models/product'
import type { ReviewDraft, ReviewRating } from '@/models/review'
import ReviewDialog from '@/components/ReviewDialog'
import '@/styles/reviews.scss'

interface ProductReviewsProps {
  product: LunchProduct
}

const REVIEWS_PER_PAGE = 5
const RATINGS: ReviewRating[] = [5, 4, 3, 2, 1]

function RatingStars({ rating }: { rating: number }) {
  return (
    <span className="product-reviews__stars" role="img" aria-label={`${rating.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={star <= Math.round(rating) ? 'is-filled' : undefined} aria-hidden="true">★</span>
      ))}
    </span>
  )
}

function ProductReviews({
  product,
}: ProductReviewsProps) {
  const user = useAppSelector(selectCurrentUser)
  return <AccountProductReviews key={`${user?.id ?? 'guest'}:${product.id}`} product={product} />
}

function AccountProductReviews({
  product,
}: ProductReviewsProps) {
  const user = useAppSelector(selectCurrentUser)
  const isAuthenticated = useAppSelector(
    selectIsAuthenticated
  )
  const authLoading = useAppSelector(selectAuthLoading)
  const location = useLocation()
  const menuHref = useOutletContext<string>()
  const { orders } = useOrders(isAuthenticated ? user?.id ?? null : null)
  const sectionRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (location.hash === '#reviews') sectionRef.current?.scrollIntoView({ block: 'start' })
  }, [location.hash])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [selectedRating, setSelectedRating] = useState<ReviewRating | 'all'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const listRef = useRef<HTMLDivElement>(null)

  const {
    allReviews,
    reviews,
    averageRating,
    reviewCount,
  } = useReviews(
    product.id,
    product.baseRating ?? 0,
    product.baseReviewCount ?? 0
  )

  const sampleReviews = getSampleReviews(product.id)

  const reviewableOrders =
    isAuthenticated && user
      ? getReviewableOrders(
          user.id,
          product.id,
          allReviews,
          orders,
        )
      : []

  const displayedReviews = [
    ...reviews.map((review) => ({
      ...review,
      isSample: false,
    })),
    ...sampleReviews.map((review) => ({
      ...review,
      isSample: true,
    })),
  ].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  )

  // Tổng quan luôn dùng toàn bộ nhận xét; lọc và phân trang chỉ áp dụng cho danh sách.
  const distribution = RATINGS.map((rating) => ({
    rating,
    count: displayedReviews.filter((review) => review.rating === rating).length,
  }))
  const filteredReviews = selectedRating === 'all'
    ? displayedReviews
    : displayedReviews.filter((review) => review.rating === selectedRating)
  const totalPages = Math.ceil(filteredReviews.length / REVIEWS_PER_PAGE)
  const page = Math.min(currentPage, Math.max(1, totalPages))
  const pageStart = (page - 1) * REVIEWS_PER_PAGE
  const pageReviews = filteredReviews.slice(pageStart, pageStart + REVIEWS_PER_PAGE)

  function changeRating(rating: ReviewRating | 'all') {
    setSelectedRating(rating)
    setCurrentPage(1)
  }

  function changePage(nextPage: number) {
    setCurrentPage(nextPage)
    listRef.current?.focus({ preventScroll: true })
    listRef.current?.scrollIntoView({ block: 'start' })
  }

  const loginHref = buildLoginHref(location.pathname + location.search + '#reviews')

  function handleWriteReview() {
    setMessage('')

    if (!isAuthenticated || !user) {
      setMessage('Vui lòng đăng nhập để đánh giá.')
      return
    }

    if (reviewableOrders.length === 0) {
      setMessage(
        'Bạn cần có đơn hàng đã hoàn tất chứa món này và chưa đánh giá món trong đơn đó.'
      )
      return
    }

    setDialogOpen(true)
  }

  function handleSubmit(draft: ReviewDraft) {
    if (!isAuthenticated || !user) {
      return 'Vui lòng đăng nhập để đánh giá.'
    }

    const userName =
      `${user.firstName} ${user.lastName}`.trim() ||
      user.username

    const result = submitReview(user.id, userName, draft, orders)

    if (!result.success) {
      return result.message
    }

    setMessage(
      'Đánh giá thành công! Cảm ơn bạn đã chia sẻ trải nghiệm.'
    )
    changeRating('all')

    return null
  }

  return (
    <section
      ref={sectionRef}
      className="product-reviews"
      id="reviews"
    >
      <div className="product-reviews__header">
        <div>
          <h2>Đánh giá món ăn</h2>
          <p>
            Chia sẻ trải nghiệm của bạn cùng LunchGo.
          </p>
        </div>

        <button
          type="button"
          className="site-button site-button--primary"
          disabled={authLoading}
          onClick={handleWriteReview}
        >
          Viết đánh giá
        </button>
      </div>

      <div className="product-reviews__overview">
        <div className="product-reviews__summary">
          <strong>
          {reviewCount > 0
            ? averageRating.toLocaleString('vi-VN', {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })
            : '—'}
          </strong>
          <RatingStars rating={averageRating} />
          <p>{reviewCount} lượt đánh giá</p>
        </div>
        <div className="product-reviews__distribution">
          <h3>Phân bố đánh giá</h3>
          {distribution.map(({ rating, count }) => (
            <button
              key={rating}
              type="button"
              className="product-reviews__distribution-row"
              aria-label={`Lọc ${rating} sao, ${count} đánh giá`}
              aria-pressed={selectedRating === rating}
              onClick={() => changeRating(rating)}
            >
              <span>{rating} sao</span>
              <span className="product-reviews__bar" aria-hidden="true">
                <span style={{ width: `${displayedReviews.length ? count / displayedReviews.length * 100 : 0}%` }} />
              </span>
              <span>{count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="product-reviews__filters" role="group" aria-label="Lọc đánh giá theo số sao">
        {(['all', ...RATINGS] as const).map((rating) => (
          <button
            key={rating}
            type="button"
            aria-pressed={selectedRating === rating}
            onClick={() => changeRating(rating)}
          >
            {rating === 'all' ? 'Tất cả' : `${rating} sao`}
          </button>
        ))}
      </div>

      <div className="product-reviews__meta">
        <p role="status" aria-atomic="true">
          Hiển thị <strong>{filteredReviews.length ? `${pageStart + 1}–${pageStart + pageReviews.length}` : '0'} / {filteredReviews.length}</strong> đánh giá
        </p>
        <p>Mặc định: mới nhất trước · {REVIEWS_PER_PAGE} đánh giá / trang</p>
      </div>

      {message && (
        <div
          className="product-reviews__message"
          role="status"
        >
          <p>{message}</p>

          {!isAuthenticated && (
            <Link
              to={loginHref}
              state={{ fromMenu: menuHref }}
              className="site-button site-button--primary"
            >
              Đăng nhập
            </Link>
          )}

          {isAuthenticated &&
            reviewableOrders.length === 0 && (
              <Link to="/orders" state={{ fromMenu: menuHref }}>
                Xem lịch sử mua hàng →
              </Link>
            )}
        </div>
      )}

      {displayedReviews.length === 0 ? (
        <div className="product-reviews__empty">
          <span aria-hidden="true">☆</span>
          <h3>Chưa có nhận xét</h3>
          <p>
            Hãy chia sẻ trải nghiệm của bạn
            về món ăn này.
          </p>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="product-reviews__empty product-reviews__empty--filtered">
          <p>Không có đánh giá phù hợp với bộ lọc này.</p>
        </div>
      ) : (
        <div className="product-reviews__list" ref={listRef} tabIndex={-1} aria-label="Danh sách đánh giá">
          {pageReviews.map((review) => (
            <article
              key={review.id}
              className="product-review"
            >
                <div className="product-review__avatar" aria-hidden="true">
                  {review.userName
                    .charAt(0)
                    .toUpperCase()}
                </div>

              <div className="product-review__content">
                <div className="product-review__header">
                  <strong>{review.userName}</strong>
                  <time dateTime={review.createdAt}>
                    {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                  </time>
                </div>
                {!review.isSample && <small className="product-review__verified">Đã mua món này</small>}
                <RatingStars rating={review.rating} />
                {review.comment && <p className="product-review__comment">{review.comment}</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="product-reviews__pagination" aria-label="Phân trang đánh giá">
          <button type="button" aria-label="Trang đánh giá trước" disabled={page === 1} onClick={() => changePage(page - 1)}>‹</button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
            <button key={number} type="button" aria-label={`Trang đánh giá ${number}`} aria-current={page === number ? 'page' : undefined} onClick={() => changePage(number)}>{number}</button>
          ))}
          <button type="button" aria-label="Trang đánh giá tiếp theo" disabled={page === totalPages} onClick={() => changePage(page + 1)}>›</button>
        </nav>
      )}

      {dialogOpen &&
        isAuthenticated &&
        user && (
          <ReviewDialog
            key={user.id}
            productId={product.id}
            productName={product.name}
            orders={reviewableOrders}
            onClose={() => setDialogOpen(false)}
            onSubmit={handleSubmit}
          />
        )}
    </section>
  )
}

export default ProductReviews
