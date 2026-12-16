import type { SelectedOption } from '@/models/customization'
import type { DemoSeedMetadata } from './demo'

export type FulfillmentType = 'pickup' | 'delivery'
/** counter là tên cũ, tiếp tục đọc/nhận để không làm hỏng module Pickup đã tích hợp. */
export type PaymentMethod = 'cod' | 'pay_at_counter' | 'counter' | 'online'
export type PaymentStatus = 'unpaid' | 'paid'

export type OrderDraft = {
  customerName: string
  phone: string
  address: string
  note?: string
  paymentMethod: PaymentMethod
}

export interface OrderItem {
  itemId: string
  productId: string
  productName: string
  quantity: number
  unitPrice: number
  selectedOptions: SelectedOption[]
  lineTotal: number
  /** Snapshot giá món trước giảm và mức giảm NEW trên mỗi phần (đơn mới online). */
  basePrice?: number
  newDiscountAmount?: number
}

/** Ba trạng thái duy nhất cho đơn hàng demo */
export type OrderStatus = 'placed' | 'completed' | 'cancelled'

export interface Order {
  demoSeed?: DemoSeedMetadata
  orderId: string
  /** ID số của tài khoản DummyJSON; null khi đặt hàng không đăng nhập */
  userId: number | null
  customer: Omit<OrderDraft, 'paymentMethod'>
  items: OrderItem[]
  subtotal: number
  discount: number
  voucherCode: string | null
  total: number
  paymentMethod: OrderDraft['paymentMethod']
  /** Đơn demo/COD cũ có thể chưa có trường phân biệt hình thức nhận hàng. */
  fulfillmentType?: FulfillmentType
  /** Tùy chọn để tiếp tục đọc đơn COD/demo cũ, không tự gán lịch nhận. */
  pickupDate?: string
  pickupSlotId?: string
  /** Tổng quantity của món FOOD; đồ uống không tính vào số phần ăn. */
  mealCount?: number
  paymentStatus?: PaymentStatus
  paidAt?: string
  paymentReference?: string
  /** Snapshot ETA mô phỏng từ cấu hình Delivery, không tính từ địa chỉ. */
  estimatedDelivery?: DeliveryEstimate | null
  status: OrderStatus
  createdAt: string
  /** Thời điểm đơn chuyển sang completed hoặc cancelled */
  completedAt?: string
  cancelledAt?: string
}

export interface PickupOrder extends Order {
  /** Tùy chọn ở đây để các bên gọi Pickup cũ vẫn biên dịch; Service mới ghi pickup. */
  fulfillmentType?: 'pickup'
  pickupDate: string
  pickupSlotId: string
  mealCount: number
  paymentMethod: 'pay_at_counter' | 'counter' | 'online'
  paymentStatus: PaymentStatus
}

export interface DeliveryOrder extends Order {
  fulfillmentType: 'delivery'
  paymentMethod: 'cod' | 'online'
  paymentStatus: PaymentStatus
  estimatedDelivery: DeliveryEstimate | null
}

/** ETA được Service chụp theo cấu hình lúc tạo đơn; bên gọi không phải tự tính. */
export type DeliveryOrderInput = Omit<DeliveryOrder, 'estimatedDelivery'> & {
  estimatedDelivery?: DeliveryEstimate | null
}

/** JSON Server tự sinh id; id này khác mã nghiệp vụ orderId. */
export interface ApiOrder extends Order {
  id: string
}

export interface PickupSlot {
  id: string
  startTime: string
  endTime: string
  isActive: boolean
}

export interface PickupRules {
  id: 'default'
  maxMealsPerSlot: 20
  mealProductType: 'FOOD'
}

export interface PickupCapacity {
  pickupDate: string
  pickupSlotId: string
  capacity: number
  reservedMeals: number
  remainingMeals: number
  requestedMeals: number
  isAvailable: boolean
}

export interface DeliverySettings {
  id: 'default'
  /** Hai giá trị cùng null khi chưa cấu hình; không tự đặt một ETA mặc định. */
  minMinutes: number | null
  maxMinutes: number | null
}

export interface DeliveryEstimate {
  earliestAt: string
  latestAt: string
}
