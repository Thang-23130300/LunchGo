import { Link, NavLink } from 'react-router'
import lunchGoLogo from '@/assets/branding/lunchgo-logo.webp'
import type { SiteNavigation } from '@/components/layouts/siteNavigation'

function SiteFooter({ menuHref, compact, navigation }: { menuHref: string; compact: boolean; navigation: SiteNavigation }) {
  const navigationState = { fromMenu: menuHref }

  if (compact) {
    return (
      <footer className="site-footer site-footer--compact">
        <div className="site-container">
          <div className="site-footer__bar">
            <div>
              <Link className="site-brand" to="/" aria-label="LunchGo" state={navigationState}>
                <span className="site-brand__mark" aria-hidden="true"><img src={lunchGoLogo} alt="" /></span>
                <span>Lunch <span className="site-brand__accent">Go.</span></span>
              </Link>
              <p className="site-footer__description">Cửa hàng đồ ăn trưa tại tòa nhà văn phòng · Nhận tại quầy hoặc giao tận nơi.</p>
            </div>
            <nav aria-label="Điều hướng cuối trang">
              {Object.values(navigation).map(({ id, to, label }) => <NavLink key={id} to={to} state={navigationState} end>{label}</NavLink>)}
              <NavLink to="/checkout" state={navigationState}>Thanh toán</NavLink>
            </nav>
          </div>
          <small className="site-footer__copyright">© 2026 LunchGo · Không thu tiền thật.</small>
        </div>
      </footer>
    )
  }

  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="site-footer__columns">
          <div>
            <Link className="site-brand" to="/" state={navigationState} aria-label="LunchGo">
              <span className="site-brand__mark" aria-hidden="true"><img src={lunchGoLogo} alt="" /></span>
              <span>Lunch <span className="site-brand__accent">Go.</span></span>
            </Link>
            <p className="site-footer__description">
              Cửa hàng đồ ăn trưa tại tòa nhà văn phòng, phục vụ nhân viên và khách hàng bên ngoài. Đặt trước để nhận tại quầy hoặc chọn giao tận nơi.
            </p>
          </div>
          <nav className="site-footer__group" aria-labelledby="footer-discover">
            <h2 id="footer-discover">Khám phá</h2>
            <NavLink to={navigation.home.to} state={navigationState} end>Trang chủ</NavLink>
            <NavLink to={navigation.menu.to} state={navigationState} end>Thực đơn</NavLink>
            <NavLink to={navigation.favorites.to} state={navigationState}>Yêu thích</NavLink>
            <Link to="/#mon-goi-y" state={navigationState}>Món nổi bật</Link>
          </nav>
          <nav className="site-footer__group" aria-labelledby="footer-order">
            <h2 id="footer-order">Đặt món</h2>
            <NavLink to={navigation.cart.to} state={navigationState}>Giỏ hàng</NavLink>
            <NavLink to="/checkout" state={navigationState}>Đặt món</NavLink>
            <Link to="/#cach-dat-mon" state={navigationState}>Hướng dẫn đặt món</Link>
          </nav>
          <div className="site-footer__group">
            <h2>Về LunchGo</h2>
            <NavLink to={navigation.account.to} state={navigationState}>Tài khoản</NavLink>
            <span>Không thanh toán thật</span>
          </div>
        </div>
        <small className="site-footer__copyright">© 2026 LunchGo</small>
      </div>
    </footer>
  )
}

export default SiteFooter
