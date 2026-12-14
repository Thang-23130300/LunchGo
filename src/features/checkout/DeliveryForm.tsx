import type { CustomerInfo } from './orderTypes'
import FormField from './FormField'

type Props = {
  info: CustomerInfo
  visibleError: (field: keyof CustomerInfo) => string | undefined
  handleChange: (field: keyof CustomerInfo, value: string) => void
  handleBlur: (field: keyof CustomerInfo) => void
}

export default function DeliveryForm({ info, visibleError, handleChange, handleBlur }: Props) {
  return (
    <>
      <div className="checkout-recipient-grid">
      <FormField
                  id="checkout-name"
                  label="Họ và tên"
                  required
                  value={info.customerName}
                  error={visibleError('customerName')}
                  autoComplete="name"
                  placeholder="Nguyễn Văn A"
                  onChange={(v) => handleChange('customerName', v)}
                  onBlur={() => handleBlur('customerName')}
                />
                <FormField
                  id="checkout-phone"
                  label="Số điện thoại"
                  required
                  type="tel"
                  inputMode="tel"
                  value={info.phone}
                  error={visibleError('phone')}
                  autoComplete="tel"
                  placeholder="0901 234 567"
                  onChange={(v) => handleChange('phone', v)}
                  onBlur={() => handleBlur('phone')}
                />
      </div>
                <FormField
                  id="checkout-address"
                  label="Địa chỉ giao hàng"
                  required
                  value={info.address}
                  error={visibleError('address')}
                  autoComplete="street-address"
                  placeholder="Số nhà, đường, phường, quận"
                  onChange={(v) => handleChange('address', v)}
                  onBlur={() => handleBlur('address')}
                />
                <FormField
                  id="checkout-note"
                  label="Ghi chú"
                  as="textarea"
                  value={info.note}
                  autoComplete="off"
                  placeholder="Ví dụ: giao giờ hành chính"
                  onChange={(v) => handleChange('note', v)}
                  onBlur={() => handleBlur('note')}
                />
      
    </>
  )
}
