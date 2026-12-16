import type { CustomerInfo } from './orderTypes'

function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  return /^\+?[\d\s().-]+$/.test(value.trim()) && digits.length >= 7 && digits.length <= 15
}

/**
 * Kiểm tra địa chỉ giao hàng hợp lệ.
 * Yêu cầu: ít nhất 10 ký tự, có cả chữ lẫn số (số nhà + tên đường/phường).
 */
function isValidAddress(value: string): boolean {
  const trimmed = value.trim()
  if (trimmed.length < 10) return false
  const hasLetter = /[a-zA-ZÀ-ỹ]/.test(trimmed)
  const hasDigit = /\d/.test(trimmed)
  return hasLetter && hasDigit
}

type FormErrors = Partial<Record<keyof CustomerInfo, string>>

export function validateForm(info: CustomerInfo, mode: 'pickup' | 'delivery'): FormErrors {
  const errors: FormErrors = {}
  if (!info.customerName.trim()) errors.customerName = 'Vui lòng nhập họ và tên.'
  if (!info.phone.trim()) {
    errors.phone = 'Vui lòng nhập số điện thoại.'
  } else if (!isValidPhone(info.phone)) {
    errors.phone = 'Số điện thoại không hợp lệ (cần 7–15 chữ số, có thể có mã quốc gia).'
  }
  if (!info.address.trim()) {
    errors.address = 'Vui lòng nhập địa chỉ giao hàng.'
  } else if (!isValidAddress(info.address)) {
    errors.address = 'Địa chỉ chưa hợp lệ. Vui lòng nhập đầy đủ số nhà, tên đường, phường/xã, quận/huyện.'
  }
  if (mode === 'pickup') delete errors.address
  return errors
}

