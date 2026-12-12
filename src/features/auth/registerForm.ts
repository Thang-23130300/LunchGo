import type { RegisterCredentials } from '@/models/auth'

export type RegisterFields = RegisterCredentials & { confirmPassword: string }
export type RegisterFieldErrors = Partial<Record<keyof RegisterFields, string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateRegisterFields(fields: RegisterFields): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {}

  const firstName = fields.firstName.trim()
  const lastName = fields.lastName.trim()
  if (!firstName && !lastName) {
    errors.firstName = 'Vui lòng nhập họ và tên.'
  } else if (!firstName) {
    errors.firstName = 'Vui lòng nhập họ.'
  } else if (!lastName) {
    errors.firstName = 'Vui lòng nhập tên.'
  }

  if (!fields.email.trim()) {
    errors.email = 'Vui lòng nhập email.'
  } else if (!EMAIL_RE.test(fields.email.trim())) {
    errors.email = 'Email không hợp lệ.'
  }

  if (!fields.username.trim()) {
    errors.username = 'Vui lòng nhập tên đăng nhập.'
  } else if (fields.username.trim().length < 3) {
    errors.username = 'Tên đăng nhập phải có ít nhất 3 ký tự.'
  }

  if (!fields.password) {
    errors.password = 'Vui lòng nhập mật khẩu.'
  } else if (fields.password.length < 6) {
    errors.password = 'Mật khẩu phải có ít nhất 6 ký tự.'
  }

  if (!fields.confirmPassword) {
    errors.confirmPassword = 'Vui lòng xác nhận mật khẩu.'
  } else if (fields.password && fields.confirmPassword !== fields.password) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.'
  }

  return errors
}
