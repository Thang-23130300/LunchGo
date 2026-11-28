export function createSiteNavigation(menuHref: string, accountHref: string) {
  return {
    home: { id: 'home', to: '/', label: 'Trang chủ' },
    menu: { id: 'menu', to: menuHref, label: 'Thực đơn' },
    favorites: { id: 'favorites', to: '/favorites', label: 'Yêu thích' },
    cart: { id: 'cart', to: '/cart', label: 'Giỏ hàng' },
    account: { id: 'account', to: accountHref, label: 'Tài khoản' },
  }
}

export type SiteNavigation = ReturnType<typeof createSiteNavigation>
