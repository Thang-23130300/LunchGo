/** Mức giảm mặc định cho sản phẩm NEW; price luôn là giá gốc (VND). */
export const NEW_DISCOUNT_PERCENT = 20

export type ProductSource = 'themealdb' | 'dummyjson' | 'local'

export interface Category {
  id: string
  name: string
}

export interface Nutrition {
  calories?: number
  protein?: number
  carbohydrates?: number
  fat?: number
}

export interface Product {
  id: string
  name: string
  image: string
  category: string
  price: number
  source: ProductSource
  ingredients: string[]
  calories?: number
  nutrition?: Nutrition
  isAvailable: boolean
  /** HOT và NEW loại trừ nhau, chỉ áp dụng khi sản phẩm còn hàng. */
  isHot: boolean
  isNew: boolean
  type?: 'FOOD' | 'DRINK'
  categoryId?: string
  description?: string
  isFeatured?: boolean
  imageFileName?: string
  imageSourceUrl?: string
  baseRating?: number
  baseReviewCount?: number
  baseSoldCount?: number
}

export type LunchProduct = Product

const CATEGORY_LABELS: Record<string, string> = {
  COM: 'Cơm', BUN: 'Bún', BANHMI: 'Bánh mì', BANH: 'Bánh', CHAO: 'Cháo',
  CUON: 'Món cuốn', MI: 'Mì', SALAD: 'Salad', PHOHUTIEU: 'Phở / Hủ tiếu', DOUONG: 'Đồ uống',
}

export function getCategoryLabel(name: string): string {
  return CATEGORY_LABELS[name.trim().toUpperCase()] ?? name
}
