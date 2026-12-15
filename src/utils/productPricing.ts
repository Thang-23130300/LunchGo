import { NEW_DISCOUNT_PERCENT } from '@/models/product'
import type { LunchProduct } from '@/models/product'

/** Tỷ lệ giảm giá NEW (0.20 = 20%). */
const NEW_DISCOUNT_RATE = NEW_DISCOUNT_PERCENT / 100

/**
 * Trả về thông tin giá cho một sản phẩm.
 *
 * - `basePrice`     : giá gốc (catalog price — không bao giờ thay đổi).
 * - `discountAmount`: số tiền giảm (> 0 chỉ khi isNew === true).
 * - `effectivePrice`: giá bán thực tế = basePrice − discountAmount.
 * - `isDiscounted`  : true khi có giảm giá.
 *
 * Làm tròn tiền VNĐ đến số nguyên (Math.round).
 */
export function getProductPricing(product: Pick<LunchProduct, 'price' | 'isNew'>) {
  const basePrice = product.price
  const discountAmount = product.isNew
    ? Math.round(basePrice * NEW_DISCOUNT_RATE)
    : 0
  const effectivePrice = basePrice - discountAmount

  return {
    basePrice,
    discountAmount,
    effectivePrice,
    isDiscounted: discountAmount > 0,
  }
}
