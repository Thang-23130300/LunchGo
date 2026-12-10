/**
 * sampleOrders.ts – Dữ liệu đơn mẫu cho Tiến (Người 3)
 *
 * Phiên bản: T-ORDERS-v1
 * Phạm vi:   6 đơn gắn với currentUserId tại thời điểm seed.
 *            3 hoàn tất (completed), 2 đã đặt (placed), 1 đã hủy (cancelled).
 * Cách dùng: Gọi seedSampleOrders(userId) sau khi xác thực thành công.
 *            Hàm chỉ chạy một lần – không nhân đôi khi F5 hay đăng nhập lại.
 */

import type { Order } from '@/models/order'
import type { UserProfile } from '@/models/auth'
import { getAccountContact } from '@/features/account/accountProfile'
import { addOrder, getOrderById } from '@/features/orders/orderStorage'
import { getBrowserStorage, type KeyValueStorage } from '@/utils/safeStorage'

/** Tiền tố ID đơn hàng riêng của Tiến để không trùng với thành viên khác. */
const PREFIX = 'T-ORD'

/** Phiên bản seed – tăng khi cần thay toàn bộ bộ đơn mẫu. */
const SEED_VERSION = 'T-ORDERS-v1'
const SEED_VERSION_KEY = 'lunchgo:seed:orders:tien'

export function buildSampleOrders(userId: number): Order[] {
  return [
    // ── Đơn 1: completed ──────────────────────────────────────────────
    {
      orderId: `${PREFIX}-001`,
      userId,
      customer: {
        customerName: 'Lê Minh Tiến',
        phone: '0901234567',
        address: '12 Nguyễn Trãi, Quận 1, TP.HCM',
        note: 'Giao trước 12h trưa',
      },
      items: [
        {
          itemId: `${PREFIX}-001-I1`,
          productId: 'FOOD037',
          productName: 'Gỏi cuốn tôm thịt',
          quantity: 2,
          unitPrice: 199000,
          selectedOptions: [],
          lineTotal: 398000,
        },
        {
          itemId: `${PREFIX}-001-I2`,
          productId: 'FOOD029',
          productName: 'Bánh xèo',
          quantity: 1,
          unitPrice: 99000,
          selectedOptions: [],
          lineTotal: 99000,
        },
        {
          itemId: `${PREFIX}-001-I3`,
          productId: 'FOOD033',
          productName: 'Salad cá ngừ',
          quantity: 1,
          unitPrice: 69000,
          selectedOptions: [],
          lineTotal: 69000,
        },
      ],
      subtotal: 566000,
      discount: 0,
      voucherCode: null,
      total: 566000,
      paymentMethod: 'cod',
      status: 'completed',
      createdAt: '2026-10-05T10:30:00.000Z',
      completedAt: '2026-10-05T12:15:00.000Z',
    },

    // ── Đơn 2: completed ──────────────────────────────────────────────
    {
      orderId: `${PREFIX}-002`,
      userId,
      customer: {
        customerName: 'Lê Minh Tiến',
        phone: '0901234567',
        address: '12 Nguyễn Trãi, Quận 1, TP.HCM',
      },
      items: [
        {
          itemId: `${PREFIX}-002-I1`,
          productId: 'FOOD028',
          productName: 'Bò lá lốt cuốn bánh tráng',
          quantity: 1,
          unitPrice: 158000,
          selectedOptions: [],
          lineTotal: 158000,
        },
        {
          itemId: `${PREFIX}-002-I2`,
          productId: 'FOOD046',
          productName: 'Bánh khọt',
          quantity: 2,
          unitPrice: 59000,
          selectedOptions: [],
          lineTotal: 118000,
        },
        {
          itemId: `${PREFIX}-002-I3`,
          productId: 'FOOD034',
          productName: 'Salad hải sản',
          quantity: 1,
          unitPrice: 69000,
          selectedOptions: [],
          lineTotal: 69000,
        },
      ],
      subtotal: 345000,
      discount: 34500,
      voucherCode: 'SAVE10',
      total: 310500,
      paymentMethod: 'cod',
      status: 'completed',
      createdAt: '2026-10-12T11:00:00.000Z',
      completedAt: '2026-10-12T13:00:00.000Z',
    },

    // ── Đơn 3: completed ──────────────────────────────────────────────
    {
      orderId: `${PREFIX}-003`,
      userId,
      customer: {
        customerName: 'Lê Minh Tiến',
        phone: '0901234567',
        address: '12 Nguyễn Trãi, Quận 1, TP.HCM',
        note: 'Để trước cửa',
      },
      items: [
        {
          itemId: `${PREFIX}-003-I1`,
          productId: 'FOOD025',
          productName: 'Nem lụi cuốn rau sống',
          quantity: 1,
          unitPrice: 199000,
          selectedOptions: [],
          lineTotal: 199000,
        },
        {
          itemId: `${PREFIX}-003-I2`,
          productId: 'FOOD047',
          productName: 'Bánh gối',
          quantity: 2,
          unitPrice: 59000,
          selectedOptions: [],
          lineTotal: 118000,
        },
        {
          itemId: `${PREFIX}-003-I3`,
          productId: 'FOOD050',
          productName: 'Salad ức gà',
          quantity: 1,
          unitPrice: 99000,
          selectedOptions: [],
          lineTotal: 99000,
        },
        {
          itemId: `${PREFIX}-003-I4`,
          productId: 'FOOD036',
          productName: 'Salad bơ trứng cút',
          quantity: 1,
          unitPrice: 69000,
          selectedOptions: [],
          lineTotal: 69000,
        },
      ],
      subtotal: 485000,
      discount: 0,
      voucherCode: null,
      total: 485000,
      paymentMethod: 'cod',
      status: 'completed',
      createdAt: '2026-10-20T09:00:00.000Z',
      completedAt: '2026-10-20T11:30:00.000Z',
    },

    // ── Đơn 4: placed ─────────────────────────────────────────────────
    {
      orderId: `${PREFIX}-004`,
      userId,
      customer: {
        customerName: 'Lê Minh Tiến',
        phone: '0901234567',
        address: '12 Nguyễn Trãi, Quận 1, TP.HCM',
      },
      items: [
        {
          itemId: `${PREFIX}-004-I1`,
          productId: 'FOOD038',
          productName: 'Phở cuốn thịt bò',
          quantity: 2,
          unitPrice: 199000,
          selectedOptions: [],
          lineTotal: 398000,
        },
        {
          itemId: `${PREFIX}-004-I2`,
          productId: 'FOOD031',
          productName: 'Bánh bao nhân thịt trứng muối',
          quantity: 2,
          unitPrice: 39000,
          selectedOptions: [],
          lineTotal: 78000,
        },
      ],
      subtotal: 476000,
      discount: 0,
      voucherCode: null,
      total: 476000,
      paymentMethod: 'cod',
      status: 'placed',
      createdAt: '2026-11-28T08:30:00.000Z',
    },

    // ── Đơn 5: placed ─────────────────────────────────────────────────
    {
      orderId: `${PREFIX}-005`,
      userId,
      customer: {
        customerName: 'Lê Minh Tiến',
        phone: '0901234567',
        address: '12 Nguyễn Trãi, Quận 1, TP.HCM',
        note: 'Gọi trước khi giao',
      },
      items: [
        {
          itemId: `${PREFIX}-005-I1`,
          productId: 'FOOD041',
          productName: 'Bò tơ cuốn rau rừng',
          quantity: 1,
          unitPrice: 199000,
          selectedOptions: [],
          lineTotal: 199000,
        },
        {
          itemId: `${PREFIX}-005-I2`,
          productId: 'FOOD045',
          productName: 'Bánh chưng',
          quantity: 2,
          unitPrice: 59000,
          selectedOptions: [],
          lineTotal: 118000,
        },
        {
          itemId: `${PREFIX}-005-I3`,
          productId: 'FOOD052',
          productName: 'Salad cải kale',
          quantity: 1,
          unitPrice: 99000,
          selectedOptions: [],
          lineTotal: 99000,
        },
      ],
      subtotal: 416000,
      discount: 0,
      voucherCode: null,
      total: 416000,
      paymentMethod: 'cod',
      status: 'placed',
      createdAt: '2026-12-01T14:00:00.000Z',
    },

    // ── Đơn 6: cancelled ──────────────────────────────────────────────
    {
      orderId: `${PREFIX}-006`,
      userId,
      customer: {
        customerName: 'Lê Minh Tiến',
        phone: '0901234567',
        address: '12 Nguyễn Trãi, Quận 1, TP.HCM',
      },
      items: [
        {
          itemId: `${PREFIX}-006-I1`,
          productId: 'FOOD026',
          productName: 'Bánh tráng cuốn thịt heo',
          quantity: 1,
          unitPrice: 199000,
          selectedOptions: [],
          lineTotal: 199000,
        },
        {
          itemId: `${PREFIX}-006-I2`,
          productId: 'FOOD030',
          productName: 'Bánh giò',
          quantity: 2,
          unitPrice: 59000,
          selectedOptions: [],
          lineTotal: 118000,
        },
        {
          itemId: `${PREFIX}-006-I3`,
          productId: 'FOOD049',
          productName: 'Salad trái cây',
          quantity: 1,
          unitPrice: 99000,
          selectedOptions: [],
          lineTotal: 99000,
        },
      ],
      subtotal: 416000,
      discount: 0,
      voucherCode: null,
      total: 416000,
      paymentMethod: 'cod',
      status: 'cancelled',
      createdAt: '2026-10-30T16:00:00.000Z',
      cancelledAt: '2026-10-30T16:45:00.000Z',
    },
  ]
}

/** Nạp đúng chủ tài khoản cho cả login mới và khôi phục phiên, giữ các đơn đã sửa. */
export function seedSampleOrders(
  userId: number,
  storage: KeyValueStorage | undefined = getBrowserStorage(),
  user?: UserProfile,
): boolean {
  if (!storage || !Number.isSafeInteger(userId) || userId <= 0) return false
  const key = `${SEED_VERSION_KEY}:${userId}`
  const orders = buildSampleOrders(userId)
  if (user?.id === userId) {
    const contact = getAccountContact(user, storage)
    for (const order of orders) {
      order.customer = {
        ...order.customer,
        customerName: `${user.firstName} ${user.lastName}`.trim() || user.username,
        phone: contact.phone || order.customer.phone,
        address: contact.address || order.customer.address,
      }
    }
  }
  try {
    const complete = orders.every((order) => getOrderById(order.orderId, userId, storage) !== null)
    if (storage.getItem(key) === SEED_VERSION && complete) return true
    for (const order of orders) {
      if (!getOrderById(order.orderId, userId, storage) && !addOrder(order, storage)) return false
    }
    storage.setItem(key, SEED_VERSION)
    return storage.getItem(key) === SEED_VERSION
  } catch { return false }
}
