import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useAppSelector } from '@/app/hooks'
import { usePageTitle } from '@/app/usePageTitle'
import type { AppDispatch } from '@/app/store'
import Breadcrumb from '@/components/Breadcrumb'
import ProductCard from '@/components/ProductCard'
import { addToCart } from '@/features/cart/cartSlice'
import { selectCatalog } from '@/features/catalog/catalogSlice'
import { useLocation, useRevalidator, useSearchParams } from 'react-router'
import { getProductPricing } from '@/utils/productPricing'
import type { LunchProduct } from '@/models/product'
import '@/styles/menu.scss'
import { useFavorites } from '@/features/favorites/useFavorites'

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_CATEGORIES = 'Tất cả'

// IDs danh mục "Món nước" (Bún + Phở/Hủ tiếu + Mì)
const MON_NUOC_IDS = new Set(['CAT02', 'CAT03', 'CAT04'])
const MON_NUOC_NAMES = new Set(['Bun', 'PhoHuTieu', 'Mi'])
const MON_NUOC_LABEL = 'Món nước'

const CATEGORY_LABELS: Record<string, string> = {
  Com: 'Cơm',
  Bun: 'Bún',
  PhoHuTieu: 'Phở / Hủ tiếu',
  Mi: 'Mì',
  BanhMi: 'Bánh mì',
  Cuon: 'Món cuốn',
  Banh: 'Bánh',
  Chao: 'Cháo',
  Salad: 'Salad',
  DoUong: 'Đồ uống',
}

// 9 danh mục hiển thị trên thanh icon (theo thứ tự spec V1.2)
const UI_CATEGORIES = [
  ALL_CATEGORIES,
  'Com',
  MON_NUOC_LABEL,
  'BanhMi',
  'Cuon',
  'Banh',
  'Chao',
  'Salad',
  'DoUong',
] as const

const PAGE_SIZE_OPTIONS = [12, 24, 48]
const DEFAULT_PAGE_SIZE = 12

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'hot' | 'new' | 'sale'
const VALID_SORTS: SortOption[] = ['default', 'price_asc', 'price_desc', 'hot', 'new', 'sale']

type MenuQuery = {
  q: string
  category: string
  sort: SortOption
  page: number
  pageSize: number
}

const SORT_LABELS: Record<SortOption, string> = {
  default: 'Mặc định',
  price_asc: 'Giá tăng dần',
  price_desc: 'Giá giảm dần',
  hot: 'Món bán chạy',
  new: 'Món mới',
  sale: 'Khuyến mãi',
}

// ─── SVG Icons (Set2 gốc từ LunchGo-Homepage-Assets/01-category-set2) ─────────

function IconTatCa() {
  // Icon quyển thực đơn — từ HTML V1.2 (không có trong Set2)
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="12" y="8" width="40" height="48" rx="6" fill="#e8f1ec" stroke="#5D7C64" strokeWidth="2.5"/>
      <rect x="12" y="8" width="10" height="48" rx="4" fill="#5D7C64"/>
      <rect x="27" y="20" width="18" height="2.8" rx="1.4" fill="#5D7C64"/>
      <rect x="27" y="28" width="14" height="2.8" rx="1.4" fill="#5D7C64"/>
      <rect x="27" y="36" width="16" height="2.8" rx="1.4" fill="#5D7C64"/>
      <circle cx="17" cy="21" r="2" fill="#f2a33a"/>
      <circle cx="17" cy="29" r="2" fill="#f2a33a"/>
      <circle cx="17" cy="37" r="2" fill="#f2a33a"/>
    </svg>
  )
}

function IconCom() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="56" viewBox="0 0 64 64" width="56" aria-hidden="true">
      <circle cx="22" cy="28" fill="#fffdf7" r="10"/>
      <circle cx="42" cy="28" fill="#fffdf7" r="10"/>
      <circle cx="32" cy="23" fill="#fffdf7" r="12"/>
      <path d="M24 24h3M36 20h3M41 28h3M29 30h3" fill="none" stroke="#d8d2c2" strokeLinecap="round" strokeWidth="2.5"/>
      <path d="M6 32H58C56 47 46 55 32 55S8 47 6 32Z" fill="#5D7C64"/>
      <rect fill="#496350" height="5" rx="2" width="18" x="23" y="53"/>
      <path d="M12 39Q32 47 52 39" fill="none" stroke="#dfe8e0" strokeLinecap="round" strokeWidth="2"/>
    </svg>
  )
}

function IconMonNuoc() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="56" viewBox="0 0 64 64" width="56" aria-hidden="true">
      <path d="M36 30L56 6M44 31L62 13" fill="none" stroke="#5D7C64" strokeLinecap="round" strokeWidth="3"/>
      <ellipse cx="32" cy="32" fill="#e8c27a" rx="26" ry="9"/>
      <path d="M13 33q8-8 17 0t17-1" fill="none" stroke="#fffdf7" strokeLinecap="round" strokeWidth="2.5"/>
      <ellipse cx="22" cy="29" fill="#a85248" rx="8" ry="4"/>
      <circle cx="39" cy="28" fill="#4f8f3a" r="3"/>
      <circle cx="47" cy="32" fill="#d6453d" r="2.5"/>
      <path d="M6 32H58C56 47 46 55 32 55S8 47 6 32Z" fill="#5D7C64"/>
      <rect fill="#496350" height="5" rx="2" width="18" x="23" y="53"/>
      <path d="M12 39Q32 47 52 39" fill="none" stroke="#dfe8e0" strokeLinecap="round" strokeWidth="2"/>
    </svg>
  )
}

function IconBanhMi() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="56" viewBox="0 0 64 64" width="56" aria-hidden="true">
      <ellipse cx="32" cy="46" fill="#5D7C64" rx="29" ry="13"/>
      <ellipse cx="32" cy="44" fill="#dfe8e0" rx="23" ry="9"/>
      <path d="M7 37C7 22 44 9 55 17S51 42 31 46 7 47 7 37Z" fill="#d9903d"/>
      <path d="M12 34C24 34 42 26 54 20" fill="none" stroke="#5b9b3a" strokeLinecap="round" strokeWidth="5"/>
      <path d="M13 37C26 38 44 30 53 24" fill="none" stroke="#d6453d" strokeLinecap="round" strokeWidth="2.5"/>
      <path d="M20 24l6 5M31 19l6 5M42 16l5 4" fill="none" stroke="#f6c877" strokeLinecap="round" strokeWidth="3"/>
    </svg>
  )
}

function IconMonCuon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="56" viewBox="0 0 64 64" width="56" aria-hidden="true">
      <ellipse cx="32" cy="46" fill="#5D7C64" rx="29" ry="13"/>
      <ellipse cx="32" cy="44" fill="#dfe8e0" rx="23" ry="9"/>
      <rect fill="#f4efe2" height="13" rx="6.5" width="36" x="10" y="33"/>
      <path d="M16 40q6-5 12 0" fill="none" stroke="#ee7d55" strokeLinecap="round" strokeWidth="4"/>
      <path d="M30 40h10" fill="none" stroke="#5b9b3a" strokeLinecap="round" strokeWidth="4"/>
      <rect fill="#f4efe2" height="13" rx="6.5" width="36" x="18" y="21"/>
      <path d="M24 28q6-5 12 0" fill="none" stroke="#ee7d55" strokeLinecap="round" strokeWidth="4"/>
      <path d="M38 28h10" fill="none" stroke="#5b9b3a" strokeLinecap="round" strokeWidth="4"/>
    </svg>
  )
}

function IconBanh() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="56" viewBox="0 0 64 64" width="56" aria-hidden="true">
      <ellipse cx="32" cy="46" fill="#5D7C64" rx="29" ry="13"/>
      <ellipse cx="32" cy="44" fill="#dfe8e0" rx="23" ry="9"/>
      <path d="M10 28L54 24V44L10 48Z" fill="#f4d58d"/>
      <path d="M11 38L53 34" fill="none" stroke="#d6453d" strokeLinecap="round" strokeWidth="4"/>
      <path d="M10 28L36 14L54 24Z" fill="#f7a8b8"/>
      <circle cx="34" cy="16" fill="#d6453d" r="5"/>
      <path d="M35 12q2-6 7-7" fill="none" stroke="#5D7C64" strokeLinecap="round" strokeWidth="2"/>
    </svg>
  )
}

function IconChao() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="56" viewBox="0 0 64 64" width="56" aria-hidden="true">
      <path d="M40 31L58 10" fill="none" stroke="#5D7C64" strokeLinecap="round" strokeWidth="6"/>
      <ellipse cx="32" cy="32" fill="#f3ead2" rx="26" ry="9"/>
      <circle cx="22" cy="31" fill="#b8741a" r="3"/>
      <circle cx="29" cy="34" fill="#c9874a" r="2.5"/>
      <path d="M32 28l4 2M38 34l4-1M18 35l4 1" fill="none" stroke="#4f8f3a" strokeLinecap="round" strokeWidth="2.5"/>
      <path d="M6 32H58C56 47 46 55 32 55S8 47 6 32Z" fill="#5D7C64"/>
      <rect fill="#496350" height="5" rx="2" width="18" x="23" y="53"/>
      <path d="M12 39Q32 47 52 39" fill="none" stroke="#dfe8e0" strokeLinecap="round" strokeWidth="2"/>
      <path d="M22 20q-4-5 0-10M32 20q-4-5 0-10" fill="none" stroke="#c9c2b4" strokeLinecap="round" strokeWidth="2.5"/>
    </svg>
  )
}

function IconSalad() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="56" viewBox="0 0 64 64" width="56" aria-hidden="true">
      <circle cx="17" cy="29" fill="#6cab3f" r="9"/>
      <circle cx="30" cy="23" fill="#8cc152" r="11"/>
      <circle cx="46" cy="28" fill="#5b9b3a" r="10"/>
      <circle cx="24" cy="30" fill="#e5533d" r="5"/>
      <circle cx="39" cy="25" fill="#f08a2c" r="5"/>
      <circle cx="37" cy="32" fill="#d8efb5" r="6"/>
      <circle cx="37" cy="32" fill="#8cc152" r="3"/>
      <path d="M6 32H58C56 47 46 55 32 55S8 47 6 32Z" fill="#5D7C64"/>
      <rect fill="#496350" height="5" rx="2" width="18" x="23" y="53"/>
      <path d="M12 39Q32 47 52 39" fill="none" stroke="#dfe8e0" strokeLinecap="round" strokeWidth="2"/>
    </svg>
  )
}

function IconDoUong() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="56" viewBox="0 0 64 64" width="56" aria-hidden="true">
      <path d="M36 24L45 4" fill="none" stroke="#5D7C64" strokeLinecap="round" strokeWidth="4"/>
      <path d="M15 18H49L44 58H20Z" fill="#e8f1f2"/>
      <path d="M18 29H46L43 55H21Z" fill="#f2a33a"/>
      <rect fill="#ffd58a" height="10" rx="3" width="10" x="23" y="32"/>
      <rect fill="#ffd58a" height="9" rx="3" width="9" x="32" y="42"/>
      <path d="M15 18H49L44 58H20Z" fill="none" stroke="#5D7C64" strokeLinecap="round" strokeWidth="3"/>
      <circle cx="48" cy="20" fill="#f8c93a" r="8"/>
      <circle cx="48" cy="20" fill="#ffe58a" r="5"/>
    </svg>
  )
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  [ALL_CATEGORIES]: <IconTatCa />,
  Com: <IconCom />,
  [MON_NUOC_LABEL]: <IconMonNuoc />,
  BanhMi: <IconBanhMi />,
  Cuon: <IconMonCuon />,
  Banh: <IconBanh />,
  Chao: <IconChao />,
  Salad: <IconSalad />,
  DoUong: <IconDoUong />,
}

const CATEGORY_DISPLAY_LABELS: Record<string, string> = {
  [ALL_CATEGORIES]: 'Tất cả',
  Com: 'Cơm',
  [MON_NUOC_LABEL]: 'Món nước',
  BanhMi: 'Bánh mì',
  Cuon: 'Món cuốn',
  Banh: 'Bánh',
  Chao: 'Cháo',
  Salad: 'Salad',
  DoUong: 'Đồ uống',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sortProducts(list: LunchProduct[], sort: SortOption): LunchProduct[] {
  if (sort === 'price_asc') return [...list].sort((a, b) => getProductPricing(a).effectivePrice - getProductPricing(b).effectivePrice)
  if (sort === 'price_desc') return [...list].sort((a, b) => getProductPricing(b).effectivePrice - getProductPricing(a).effectivePrice)
  // hot / new / sale: thứ tự mặc định, filter đã xử lý ở filteredProducts
  return list
}

function normalizeKeyword(value: string): string {
  return value.normalize('NFC').trim()
}

function searchKey(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().trim()
}

function readPositiveInteger(value: string | null): number | undefined {
  if (!value || !/^\d+$/.test(value)) return undefined
  const number = Number(value)
  return Number.isSafeInteger(number) && number > 0 ? number : undefined
}

function buildSearch(params: MenuQuery): string {
  const sp = new URLSearchParams()
  if (params.q) sp.set('q', params.q)
  if (params.category !== ALL_CATEGORIES) sp.set('category', params.category)
  if (params.sort !== 'default') sp.set('sort', params.sort)
  if (params.page > 1) sp.set('page', String(params.page))
  if (params.pageSize !== DEFAULT_PAGE_SIZE) sp.set('pageSize', String(params.pageSize))
  const s = sp.toString()
  return s ? `?${s}` : ''
}

/** Kiểm tra product có thuộc danh mục UI đang chọn không */
function matchesUiCategory(
  product: LunchProduct,
  selected: string,
  categoryNamesById: Map<string, string>,
): boolean {
  if (selected === ALL_CATEGORIES) return true

  const catName = categoryNamesById.get(product.categoryId ?? '') ?? product.category
  const catId = product.categoryId ?? ''

  if (selected === MON_NUOC_LABEL) {
    return MON_NUOC_IDS.has(catId) || MON_NUOC_NAMES.has(catName)
  }

  return catName === selected
}

/** Lấy tên danh mục hiển thị cho card — gộp Món nước */
function getDisplayCategoryName(
  product: LunchProduct,
  categoryNamesById: Map<string, string>,
): string {
  const catName = categoryNamesById.get(product.categoryId ?? '') ?? product.category
  const catId = product.categoryId ?? ''
  if (MON_NUOC_IDS.has(catId) || MON_NUOC_NAMES.has(catName)) {
    return CATEGORY_LABELS[catName] ?? catName
  }
  return CATEGORY_LABELS[catName] ?? catName
}

// ─── Component ────────────────────────────────────────────────────────────────

function MenuPage() {
  usePageTitle('Thực đơn')
  const dispatch = useDispatch<AppDispatch>()
  const { isFavorite, toggleFavorite, authLoading } = useFavorites()
  const {
    products,
    status,
    categories: catalogCategories,
    categoriesStatus,
  } = useAppSelector(selectCatalog)
  const cartItems = useAppSelector((state) => state.cart.items)
  const loading = status === 'idle'
  const apiError = status === 'error'
  const { state: revalidationState, revalidate } = useRevalidator()

  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [inputDraft, setInputDraft] = useState<{ key: string; text: string } | null>(null)
  const [addedProduct, setAddedProduct] = useState<{ id: string; count: number }>()
  const searchInput = useRef<HTMLInputElement>(null)
  const composing = useRef(false)
  const pendingSearch = useRef<{ key: string; search: string } | null>(null)

  const keyword = normalizeKeyword(searchParams.get('q') ?? '')
  if (inputDraft && inputDraft.key !== location.key) setInputDraft(null)
  const inputValue = inputDraft?.key === location.key ? inputDraft.text : keyword
  const rawSort = searchParams.get('sort')
  const sort = VALID_SORTS.find((option) => option === rawSort) ?? 'default'
  const page = readPositiveInteger(searchParams.get('page')) ?? 1
  const rawPageSize = readPositiveInteger(searchParams.get('pageSize')) ?? DEFAULT_PAGE_SIZE
  const pageSize = PAGE_SIZE_OPTIONS.includes(rawPageSize) ? rawPageSize : DEFAULT_PAGE_SIZE
  const rawCategory = searchParams.get('category')

  const categoryNamesById = useMemo(
    () => new Map(catalogCategories.map((category) => [category.id, category.name])),
    [catalogCategories],
  )

  // Danh mục UI đang chọn — mặc định Tất cả
  const selectedUiCategory = useMemo(() => {
    if (!rawCategory) return ALL_CATEGORIES
    // Kiểm tra có khớp với UI_CATEGORIES không
    const found = (UI_CATEGORIES as readonly string[]).find((c) => c === rawCategory)
    return found ?? ALL_CATEGORIES
  }, [rawCategory])

  const filteredProducts = useMemo(() => {
    const kw = searchKey(keyword)
    return products.filter((p) => {
      const matchesKeyword =
        !kw ||
        searchKey(p.name).includes(kw) ||
        p.ingredients.some((ing) => searchKey(ing).includes(kw))
      const matchesCat = matchesUiCategory(p, selectedUiCategory, categoryNamesById)
      const matchesSort =
        sort !== 'hot' && sort !== 'new' && sort !== 'sale' ? true :
        sort === 'hot' ? (p.isHot && p.isAvailable) :
        sort === 'new' ? (p.isNew && p.isAvailable) :
        /* sale */        (p.isNew && p.isAvailable)
      return matchesKeyword && matchesCat && matchesSort
    })
  }, [products, keyword, selectedUiCategory, categoryNamesById, sort])

  const sortedProducts = useMemo(
    () => sortProducts(filteredProducts, sort),
    [filteredProducts, sort],
  )

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(sortedProducts.length / pageSize)),
    [sortedProducts.length, pageSize],
  )

  const safePage = useMemo(
    () => Math.min(page, totalPages),
    [page, totalPages],
  )

  const query: MenuQuery = useMemo(
    () => ({ q: keyword, category: selectedUiCategory, sort, page: safePage, pageSize }),
    [keyword, selectedUiCategory, sort, safePage, pageSize],
  )

  const canonicalSearch = useMemo(
    () => buildSearch(query),
    [query],
  )

  const hasActiveFilters = useMemo(
    () =>
      keyword !== '' ||
      selectedUiCategory !== ALL_CATEGORIES ||
      sort !== 'default' ||
      pageSize !== DEFAULT_PAGE_SIZE,
    [keyword, selectedUiCategory, sort, pageSize],
  )

  useEffect(() => {
    pendingSearch.current = null
  }, [location.key])

  useEffect(() => {
    if (!loading && !apiError && revalidationState !== 'loading' && location.search !== canonicalSearch) {
      setSearchParams(canonicalSearch, { replace: true })
    }
  }, [loading, apiError, revalidationState, location.search, canonicalSearch, setSearchParams])

  const pagedProducts = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sortedProducts.slice(start, start + pageSize)
  }, [sortedProducts, safePage, pageSize])

  function updateParams(patch: Partial<MenuQuery>) {
    const search = buildSearch({ ...query, ...patch })
    if (search === location.search) return
    if (pendingSearch.current?.key === location.key && pendingSearch.current.search === search) return
    pendingSearch.current = { key: location.key, search }
    setSearchParams(search)
  }

  function handleKeywordChange(value: string) {
    setInputDraft({ key: location.key, text: value })
    const q = normalizeKeyword(value)
    if (!composing.current && q !== keyword) updateParams({ q, page: 1 })
  }

  function handleUiCategoryChange(value: string) {
    updateParams({ category: value, page: 1 })
  }

  function handleSortChange(value: SortOption) {
    updateParams({ sort: value, page: 1 })
  }

  function handlePageSizeChange(value: number) {
    updateParams({ pageSize: value, page: 1 })
  }

  function clearFilters() {
    setInputDraft(null)
    updateParams({ q: '', category: ALL_CATEGORIES, sort: 'default', page: 1, pageSize: DEFAULT_PAGE_SIZE })
    searchInput.current?.focus()
  }

  function handleAddToCart(productId: string) {
    dispatch(addToCart(productId))
    const previousQuantity = cartItems.reduce(
      (sum, item) => item.productId === productId ? sum + item.quantity : sum,
      0,
    )
    setAddedProduct({ id: productId, count: previousQuantity + 1 })
  }

  // Tạo label mô tả danh mục hiện tại
  const activeCategoryLabel =
    selectedUiCategory === ALL_CATEGORIES
      ? 'Tất cả danh mục'
      : CATEGORY_DISPLAY_LABELS[selectedUiCategory] ?? selectedUiCategory

  return (
    <section className="menu-page">
      <Breadcrumb items={[{ label: 'Thực đơn' }]} />

      {/* ── Soft Gray Block ─────────────────────────────────────────────── */}
      <div className="menu-soft-block">

        {/* Banner */}
        <div className="menu-banner">
          <p className="menu-banner__eyebrow">Thực đơn LunchGo</p>
          <h1 className="menu-banner__title">
            <span className="menu-banner__title--dark">Chọn món ngon </span>
            <span className="menu-banner__title--accent">cho hôm nay.</span>
          </h1>
          <p className="menu-banner__desc">
            Tìm kiếm, lọc và chọn những món ăn quen thuộc cho bữa trưa của bạn.
          </p>
        </div>

        {/* Search + Sort */}
        <div className="menu-search-sort">
          <div className="menu-search-sort__search">
            <label htmlFor="menu-search" className="menu-search-sort__label">
              Tìm món ăn hoặc nguyên liệu
            </label>
            <div className="menu-search-sort__input-wrap">
              <svg
                width="20" height="20" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="1.8"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m16 16 5 5" />
              </svg>
              <input
                ref={searchInput}
                id="menu-search"
                type="search"
                className="menu-search-sort__input"
                placeholder="Tìm cơm, phở, bún, nguyên liệu..."
                value={inputValue}
                onChange={(e) => handleKeywordChange(e.target.value)}
                onCompositionStart={() => { composing.current = true }}
                onCompositionEnd={(e) => {
                  composing.current = false
                  handleKeywordChange(e.currentTarget.value)
                }}
              />
            </div>
          </div>

          <div className="menu-search-sort__sort">
            <label htmlFor="menu-sort" className="menu-search-sort__label">
              Sắp xếp
            </label>
            <select
              id="menu-sort"
              className="menu-search-sort__select"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
            >
              {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                <option key={key} value={key}>{SORT_LABELS[key]}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Category bar */}
        <nav className="menu-categories" aria-label="Lọc theo danh mục">
          <ul className="menu-categories__list" role="list">
            {UI_CATEGORIES.map((cat) => {
              const isActive = cat === selectedUiCategory
              return (
                <li key={cat} className="menu-categories__item">
                  <button
                    type="button"
                    className={`menu-categories__btn${isActive ? ' is-active' : ''}`}
                    onClick={() => handleUiCategoryChange(cat)}
                    aria-pressed={isActive}
                  >
                    <span className={`menu-categories__icon menu-categories__icon--${cat.toLowerCase().replace(/\s+/g, '-')}`}>
                      {CATEGORY_ICONS[cat]}
                    </span>
                    <span className="menu-categories__label">
                      {CATEGORY_DISPLAY_LABELS[cat]}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

      </div>{/* /menu-soft-block */}

      {/* ── Errors & loading ────────────────────────────────────────────── */}
      {apiError && (
        <div className="alert alert-warning" role="alert">
          <p>Không thể tải thực đơn.</p>
          <button
            type="button"
            className="btn btn-outline-primary"
            disabled={revalidationState === 'loading'}
            onClick={() => void revalidate()}
          >
            {revalidationState === 'loading' ? 'Đang tải lại...' : 'Thử lại'}
          </button>
        </div>
      )}

      {!apiError && categoriesStatus === 'error' && (
        <div className="alert alert-warning">
          <p role="alert">Không thể tải danh mục. Bạn vẫn có thể tìm kiếm và chọn món.</p>
          <button
            type="button"
            className="btn btn-outline-primary"
            disabled={revalidationState === 'loading'}
            onClick={() => void revalidate()}
          >
            {revalidationState === 'loading' ? 'Đang tải lại...' : 'Thử lại danh mục'}
          </button>
        </div>
      )}

      {revalidationState === 'loading' && (
        <p className="text-secondary" role="status">Đang tải lại dữ liệu...</p>
      )}

      {/* ── Results count ───────────────────────────────────────────────── */}
      {!loading && !apiError && (
        <div className="menu-results-bar">
          <div>
            <p className="menu-results-bar__count" role="status">
              Tìm thấy {sortedProducts.length} món ăn
            </p>
            <p className="menu-results-bar__sub">
              {activeCategoryLabel}
              {keyword && ` · Từ khóa: "${keyword}"`}
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              className="menu-results-bar__reset"
              onClick={clearFilters}
            >
              × Xóa bộ lọc
            </button>
          )}
        </div>
      )}

      {/* ── Loading skeleton ────────────────────────────────────────────── */}
      {loading && (
        <p className="text-secondary" role="status">Đang tải thực đơn...</p>
      )}

      {/* ── Empty state ─────────────────────────────────────────────────── */}
      {!loading && !apiError && sortedProducts.length === 0 && (
        <div className="menu-empty">
          <span className="menu-empty__icon" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 5 5" />
            </svg>
          </span>
          <div role="status">
            <h2>{products.length === 0 ? 'Thực đơn hiện chưa có món ăn.' : 'Không tìm thấy món ăn phù hợp.'}</h2>
            <p>{products.length === 0 ? 'Bạn vui lòng quay lại sau.' : 'Thử tìm tên món khác hoặc thay đổi danh mục.'}</p>
          </div>
          {hasActiveFilters && (
            <button type="button" className="site-button site-button--primary" onClick={clearFilters}>
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}

      {/* ── Product Grid ────────────────────────────────────────────────── */}
      {!loading && !apiError && pagedProducts.length > 0 && (
        <>
          <div className="menu-grid">
            {pagedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={getDisplayCategoryName(product, categoryNamesById)}
                menuHref={`/menu${canonicalSearch}`}
                onAddToCart={handleAddToCart}
                isFavorite={isFavorite(product.id)}
                onToggleFavorite={authLoading ? undefined : toggleFavorite}
                statusMessage={
                  addedProduct?.id === product.id
                    ? `Đã thêm · ${addedProduct.count} phần ${product.name} trong giỏ.`
                    : undefined
                }
              />
            ))}
          </div>
        </>
      )}

      {/* ── Pagination ──────────────────────────────────────────────────── */}
      {!loading && !apiError && (
        <div className="menu-pagination">
          {/* Left: range info */}
          <p className="menu-pagination__info">
            {sortedProducts.length === 0
              ? 'Hiển thị 0 / 0 món ăn'
              : `Hiển thị ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, sortedProducts.length)} / ${sortedProducts.length} món ăn`}
          </p>

          {/* Center: page numbers */}
          {totalPages > 1 && (
            <nav aria-label="Phân trang thực đơn">
              <ul className="menu-pagination__pages">
                <li>
                  <button
                    className="menu-pagination__btn"
                    onClick={() => updateParams({ page: safePage - 1 })}
                    disabled={safePage === 1}
                    aria-label="Trang trước"
                  >
                    ‹
                  </button>
                </li>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <li key={p}>
                    <button
                      className={`menu-pagination__btn${p === safePage ? ' is-active' : ''}`}
                      onClick={() => updateParams({ page: p })}
                      aria-current={p === safePage ? 'page' : undefined}
                    >
                      {p}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    className="menu-pagination__btn"
                    onClick={() => updateParams({ page: safePage + 1 })}
                    disabled={safePage === totalPages}
                    aria-label="Trang sau"
                  >
                    ›
                  </button>
                </li>
              </ul>
            </nav>
          )}

          {/* Right: page size */}
          <div className="menu-pagination__size">
            <label htmlFor="page-size-select">Mỗi trang:</label>
            <select
              id="page-size-select"
              className="menu-pagination__size-select"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </section>
  )
}

export default MenuPage
