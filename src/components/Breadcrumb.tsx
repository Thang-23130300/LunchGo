import { Link, useOutletContext } from 'react-router'

type BreadcrumbItem = {
  label: string
  to?: string
}

function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  const context = useOutletContext<string | { menuHref: string } | undefined>()
  const menuHref = typeof context === 'string' ? context : context?.menuHref
  const navigationState = { fromMenu: menuHref }
  return (
    <nav className="page-breadcrumb" aria-label="Đường dẫn">
      <ol>
        <li><Link to="/" state={navigationState}>Trang chủ</Link></li>
        {items.map(({ label, to }, index) => (
          <li key={label}>
            <span aria-hidden="true">/</span>
            {to ? <Link to={to} state={navigationState}>{label}</Link> : (
              <span aria-current={index === items.length - 1 ? 'page' : undefined}>{label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export default Breadcrumb
