import { createBrowserRouter, createRoutesFromElements, Outlet, Route, useOutletContext } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { store } from '@/app/store'
import CustomerLayout from '@/components/layouts/CustomerLayout'
import { createCatalogLoader } from '@/features/catalog/catalogLoader'
import { MenuPage, ProductPage } from '@/features/discovery'
import CartPage from '@/pages/CartPage'
import CheckoutPage from '@/pages/CheckoutPage'
import OnlinePaymentPage from '@/pages/OnlinePaymentPage'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import AccountLayout, { type AccountContext } from '@/components/layouts/AccountLayout'
import AccountProfilePage from '@/pages/AccountProfilePage'
import OrdersPage from '@/pages/OrdersPage'
import OrderDetailPage from '@/pages/OrderDetailPage'
import FavoritesPage from '@/pages/FavoritesPage'
import VouchersPage from '@/pages/VouchersPage'
import RequireAuth from '@/components/layouts/RequireAuth'
import { initializeAuthSession } from './authInitialization'
import { selectIsAuthenticated } from '@/features/auth/authSlice'

const catalogLoader = createCatalogLoader(store)

async function accountCatalogLoader() {
  await initializeAuthSession()
  return selectIsAuthenticated(store.getState()) ? catalogLoader() : null
}

/**
 * Khi OrdersPage/FavoritesPage/OrderDetailPage render bên trong AccountLayout,
 * outlet context là AccountContext ({ user, menuHref }).
 * useMenuHref() trong các trang đó tự xử lý cả 2 dạng context — không cần wrapper.
 *
 * Tuy nhiên cần 1 layout trung gian để truyền đúng context string cho các trang
 * con không dùng useMenuHref. Dùng AccountSectionOutlet để bridge.
 */
function AccountSectionOutlet() {
  const { menuHref } = useOutletContext<AccountContext>()
  return <Outlet context={menuHref} />
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      element={<CustomerLayout />}
      hydrateFallbackElement={<CustomerLayout loading />}
    >
      <Route index element={<HomePage />} loader={catalogLoader} />
      <Route path="menu" element={<MenuPage />} loader={catalogLoader} />
      <Route path="product/:id" element={<ProductPage />} loader={catalogLoader} />
      <Route path="cart" element={<CartPage />} loader={catalogLoader} />
      <Route path="checkout" element={<CheckoutPage />} loader={catalogLoader} />
      <Route path="checkout/payment" element={<OnlinePaymentPage />} loader={initializeAuthSession} />
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route element={<RequireAuth />} loader={initializeAuthSession}>
        <Route path="account" element={<AccountLayout />}>
          <Route index element={<AccountProfilePage />} />
          {/* AccountSectionOutlet bridge: chuyển AccountContext → string cho các trang con */}
          <Route element={<AccountSectionOutlet />}>
            <Route path="orders" element={<OrdersPage />} loader={accountCatalogLoader} />
            <Route path="orders/:orderId" element={<OrderDetailPage />} />
            <Route path="favorites" element={<FavoritesPage />} loader={accountCatalogLoader} />
            <Route path="vouchers" element={<VouchersPage />} />
          </Route>
        </Route>
        <Route path="orders" element={<OrdersPage />} loader={accountCatalogLoader} />
        <Route path="orders/:orderId" element={<OrderDetailPage />} />
        <Route path="favorites" element={<FavoritesPage />} loader={accountCatalogLoader} />
      </Route>
      <Route path="*" element={<NotFoundPage />} loader={catalogLoader} />
    </Route>,
  ),
)

function AppRoutes() {
  return <RouterProvider router={router} />
}

export default AppRoutes
