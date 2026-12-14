import { Link } from 'react-router'
import { usePageTitle } from '@/app/usePageTitle'
import Breadcrumb from '@/components/Breadcrumb'
import '@/styles/not-found.scss'

const breadcrumbItems = [{ label: 'Không tìm thấy trang' }]

function NotFoundPage() {
  usePageTitle('Không tìm thấy trang')

  return (
    <section className="not-found-page">
      <div className="not-found-page__breadcrumb">
        <Breadcrumb items={breadcrumbItems} />
      </div>

      <div className="not-found-page__card" aria-labelledby="not-found-title">
        <p className="not-found-page__code" aria-hidden="true">404</p>

        <h1 id="not-found-title" className="not-found-page__title">
          Không tìm thấy trang
        </h1>

        <p className="not-found-page__description">
          Trang bạn đang tìm kiếm có thể đã bị xóa hoặc đường dẫn không còn hợp lệ.
          Hãy quay về trang chủ hoặc khám phá thực đơn của LunchGo.
        </p>

        <div className="not-found-page__actions">
          <Link to="/" className="not-found-page__btn-primary">
            Về trang chủ →
          </Link>
          <Link to="/menu" className="not-found-page__btn-outline">
            Xem thực đơn
          </Link>
        </div>
      </div>
    </section>
  )
}

export default NotFoundPage
