/**
 * useMenuHref – Lấy menuHref từ outlet context bất kể đang render trong
 * CustomerLayout (context = string) hay AccountLayout (context = AccountContext).
 *
 * CustomerLayout truyền menuHref trực tiếp dạng string.
 * AccountLayout truyền { user, menuHref }.
 * Hook này xử lý cả 2 trường hợp.
 */
import { useOutletContext } from 'react-router'

type MaybeAccountContext = { menuHref?: string } | string | null | undefined

export function useMenuHref(): string {
  const ctx = useOutletContext<MaybeAccountContext>()
  if (typeof ctx === 'string') return ctx
  if (ctx && typeof ctx === 'object' && typeof ctx.menuHref === 'string') return ctx.menuHref
  return '/menu'
}
