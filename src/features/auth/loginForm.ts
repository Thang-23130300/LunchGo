import type { LoginCredentials } from '@/models/auth'

export type LoginFields = Pick<LoginCredentials, 'identifier' | 'password'>
export type LoginFieldErrors = Partial<Record<keyof LoginFields, string>>

export function validateLoginFields(fields: LoginFields): LoginFieldErrors {
  const errors: LoginFieldErrors = {}
  const identifier = fields.identifier.trim()
  if (!identifier) errors.identifier = 'Vui lòng nhập email hoặc số điện thoại.'
  else if (identifier.includes('@') ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier) : !/^\+?\d{7,15}$/.test(identifier.replace(/[\s().-]/g, ''))) {
    errors.identifier = 'Nhập email hoặc số điện thoại hợp lệ.'
  }
  if (!fields.password.trim()) errors.password = 'Vui lòng nhập mật khẩu.'
  return errors
}

export function getLoginDestination(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') ||
      Array.from(value).some((character) =>
        character === '\\' || character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127,
      )) return '/'

  try {
    const destination = new URL(value, 'https://lunchgo.local')
    const pathname = decodeURIComponent(destination.pathname).replace(/\/+$/, '').toLowerCase()
    if (destination.origin !== 'https://lunchgo.local' || pathname === '/login') return '/'
    return `${destination.pathname}${destination.search}${destination.hash}`
  } catch {
    return '/'
  }
}

export function buildLoginHref(returnTo: unknown): string {
  return `/login?${new URLSearchParams({ returnTo: getLoginDestination(returnTo) })}`
}
