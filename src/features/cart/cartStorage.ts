
import { nanoid } from '@reduxjs/toolkit'
import type { CartItem, CartState } from '@/features/cart/cartSlice'
import {
  getBrowserStorage,
  readJson,
  writeJson,
} from '@/utils/safeStorage'
import type { KeyValueStorage } from '@/utils/safeStorage'

export const CART_STORAGE_KEY = 'lunchgo:v1:cart'
const CART_STORAGE_VERSION = 1

// Tạo khóa giỏ hàng riêng theo tài khoản.
export function getCartStorageKey(
  userId: number | null,
): string {
  return `${CART_STORAGE_KEY}:${userId ?? 'guest'}`
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  if (
    !('productId' in value) ||
    typeof value.productId !== 'string' ||
    !/^(local|themealdb|dummyjson):[^\s/]+$|^(FOOD|DRINK)\d+$/.test(
      value.productId
    )
  ) {
    return false
  }

  if (
    !('quantity' in value) ||
    typeof value.quantity !== 'number' ||
    !Number.isSafeInteger(value.quantity) ||
    value.quantity <= 0
  ) {
    return false
  }

  if (
    'itemId' in value &&
    value.itemId !== undefined &&
    typeof value.itemId !== 'string'
  ) {
    return false
  }

  if (
    'selectedOptionIds' in value &&
    value.selectedOptionIds !== undefined &&
    (
      !Array.isArray(value.selectedOptionIds) ||
      !value.selectedOptionIds.every(
        (id) => typeof id === 'string'
      )
    )
  ) {
    return false
  }

  return true
}

// Đọc giỏ hàng theo tài khoản.
// undefined: tương thích khóa cũ.
// null: giỏ hàng Guest.
// number: giỏ hàng tài khoản.
export function loadCart(
  storage: KeyValueStorage | undefined = getBrowserStorage(),
  userId?: number | null,
): CartState {
  const key = userId === undefined
    ? CART_STORAGE_KEY
    : getCartStorageKey(userId)

  const saved = readJson(key, storage)

  if (
    typeof saved !== 'object' ||
    saved === null ||
    !('version' in saved) ||
    saved.version !== CART_STORAGE_VERSION ||
    !('items' in saved) ||
    !Array.isArray(saved.items) ||
    !saved.items.every(isCartItem)
  ) {
    return { items: [], voucherCode: null }
  }

  // Tương thích giỏ hàng cũ trước khi có tùy chọn.
  const legacyProductIds = saved.items
    .filter(
      (item) =>
        item.itemId === undefined &&
        item.selectedOptionIds === undefined
    )
    .map((item) => item.productId)

  if (
    new Set(legacyProductIds).size !==
    legacyProductIds.length
  ) {
    return { items: [], voucherCode: null }
  }

  const items = saved.items.map((item) => ({
    ...item,
    itemId: item.itemId ?? nanoid(),
    selectedOptionIds: item.selectedOptionIds ?? [],
  }))

  const itemIds = items.map((item) => item.itemId)

  if (new Set(itemIds).size !== itemIds.length) {
    return { items: [], voucherCode: null }
  }

  const voucherCode =
    'voucherCode' in saved &&
    typeof saved.voucherCode === 'string' &&
    saved.voucherCode.length > 0
      ? saved.voucherCode
      : null

  const mergedGuestItemIds = 'mergedGuestItemIds' in saved && Array.isArray(saved.mergedGuestItemIds) &&
    saved.mergedGuestItemIds.every((id) => typeof id === 'string') ? saved.mergedGuestItemIds : undefined
  return { items, voucherCode, ...(mergedGuestItemIds ? { mergedGuestItemIds } : {}) }
}

/** Only called after an explicit successful login, never during session restore. */
export function mergeGuestCart(account: CartState, guest: CartState): CartState {
  const items = account.items.map((item) => ({ ...item, selectedOptionIds: [...(item.selectedOptionIds ?? [])] }))
  const received = new Set(account.mergedGuestItemIds ?? [])
  for (const item of guest.items) {
    if (item.itemId && received.has(item.itemId)) continue
    const optionIds = [...(item.selectedOptionIds ?? [])].sort()
    const existing = items.find((candidate) => candidate.productId === item.productId &&
      JSON.stringify([...(candidate.selectedOptionIds ?? [])].sort()) === JSON.stringify(optionIds))
    if (existing && Number.isSafeInteger(existing.quantity + item.quantity)) existing.quantity += item.quantity
    else items.push({ ...item, itemId: nanoid(), selectedOptionIds: optionIds })
    if (item.itemId) received.add(item.itemId)
  }
  return {
    items,
    voucherCode: account.voucherCode ?? guest.voucherCode,
    ...(received.size ? { mergedGuestItemIds: [...received] } : {}),
  }
}

// Lưu giỏ hàng vào đúng khóa của tài khoản.
export function saveCart(
  state: CartState,
  storage: KeyValueStorage | undefined,
  userId?: number | null,
) {
  const key = userId === undefined
    ? CART_STORAGE_KEY
    : getCartStorageKey(userId)

  return writeJson(
    key,
    {
      version: CART_STORAGE_VERSION,
      items: state.items,
      voucherCode: state.voucherCode,
      ...(state.mergedGuestItemIds ? { mergedGuestItemIds: state.mergedGuestItemIds } : {}),
    },
    storage,
  )
}
