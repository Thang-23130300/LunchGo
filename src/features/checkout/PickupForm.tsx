import type { CustomerInfo } from './orderTypes'
import FormField from './FormField'

type Props = {
  info: CustomerInfo
  visibleError: (field: keyof CustomerInfo) => string | undefined
  handleChange: (field: keyof CustomerInfo, value: string) => void
  handleBlur: (field: keyof CustomerInfo) => void
}

export default function PickupForm({ info, visibleError, handleChange, handleBlur }: Props) {
  return (
    <>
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
                
                <FormField
                  id="checkout-note"
                  label="Ghi chú"
                  as="textarea"
                  value={info.note}
                  autoComplete="off"
                  placeholder="Ví dụ: Không lấy dụng cụ ăn uống"
                  onChange={(v) => handleChange('note', v)}
                  onBlur={() => handleBlur('note')}
                />
      <p className="checkout-pickup-location">Địa điểm nhận món: Quầy LunchGo</p>
    </>
  )
}
