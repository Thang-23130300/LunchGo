export interface RegisterFields {
  fullName: string
  username: string
  email: string
  phone: string
  password: string
  confirmPassword: string
}
export type RegisterFieldErrors = Partial<Record<keyof RegisterFields, string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateRegisterFields(fields: RegisterFields): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {}

  if (!fields.fullName.trim()) errors.fullName = 'Vui lòng nhập họ và tên.'

  if (!fields.email.trim()) {
    errors.email = 'Vui lòng nhập email.'
  } else if (!EMAIL_RE.test(fields.email.trim())) {
    errors.email = 'Email không hợp lệ.'
  }

  if (!fields.username.trim()) {
    errors.username = 'Vui lòng nhập tên đăng nhập.'
  } else if (!/^[A-Za-z0-9_]{3,30}$/.test(fields.username.trim())) {
    errors.username = 'Dùng 3–30 ký tự chữ không dấu, số hoặc dấu gạch dưới.'
  }

  if (!fields.phone.trim()) errors.phone = 'Vui lòng nhập số điện thoại.'
  else if (!/^(?:0\d{9}|\+84\d{9})$/.test(fields.phone.trim())) {
    errors.phone = 'Nhập 10 chữ số bắt đầu bằng 0 hoặc +84 và 9 chữ số.'
  }

  if (!fields.password) {
    errors.password = 'Vui lòng nhập mật khẩu.'
  } else if (fields.password.length < 8) {
    errors.password = 'Mật khẩu phải có ít nhất 8 ký tự.'
  }

  if (!fields.confirmPassword) {
    errors.confirmPassword = 'Vui lòng xác nhận mật khẩu.'
  } else if (fields.password && fields.confirmPassword !== fields.password) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.'
  }

  return errors
}
