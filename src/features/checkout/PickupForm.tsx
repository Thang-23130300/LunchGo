import type { usePickupSchedule } from './usePickupSchedule'
import type { CustomerInfo } from './orderTypes'
import FormField from './FormField'

type Props = {
  schedule: ReturnType<typeof usePickupSchedule>
  info: CustomerInfo
  visibleError: (field: keyof CustomerInfo) => string | undefined
  handleChange: (field: keyof CustomerInfo, value: string) => void
  handleBlur: (field: keyof CustomerInfo) => void
}

export default function PickupForm({ info, visibleError, handleChange, handleBlur, schedule }: Props) {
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
                  id="checkout-note"
                  label="Ghi chú"
                  as="textarea"
                  value={info.note}
                  autoComplete="off"
                  placeholder="Ví dụ: Không lấy dụng cụ ăn uống"
                  onChange={(v) => handleChange('note', v)}
                  onBlur={() => handleBlur('note')}
                />
      <h2 className="checkout-form-card__section-title">3. Khung giờ nhận món</h2>
      <p className="checkout-pickup-location">Địa điểm nhận món: Quầy LunchGo. Xuất trình mã nhận món và đến đúng giờ đã chọn.</p>
      <section className="checkout-schedule" aria-label="Lịch nhận món">
        <label htmlFor="pickup-date">Ngày nhận món *</label>
        <input id="pickup-date" className="form-control" type="date" value={schedule.date} min={schedule.today} onChange={e => schedule.setDate(e.target.value)} />
        <p>Số phần FOOD trong giỏ: {schedule.mealCount ?? '—'} / 20</p>
        {schedule.loading && <p role="status">Đang kiểm tra sức chứa…</p>}
        {schedule.error && <p role="alert">{schedule.error}</p>}
        <button type="button" className="btn btn-outline-secondary" onClick={schedule.retry}>Tải lại khung giờ</button>
        <fieldset disabled={schedule.loading || !!schedule.error}>
          <legend>Khung giờ nhận món *</legend>
          <div className="checkout-schedule__slots">
            {schedule.slots.map(slot => {
              const capacity = schedule.capacities.find(c => c.pickupSlotId === slot.id)
              const available = slot.isActive && capacity?.isAvailable === true && !schedule.loading && !schedule.error
              return <label key={slot.id} className="checkout-schedule__slot">
                <input type="radio" name="pickup-slot" checked={schedule.slotId === slot.id} disabled={!available} onChange={() => schedule.setSlotId(slot.id)} />
                <strong>{slot.startTime} – {slot.endTime}</strong>
                <span>{!slot.isActive ? ((slot as { _pastSlot?: boolean })._pastSlot ? 'Đã qua' : 'Ngừng hoạt động') : capacity ? capacity.remainingMeals === 0 ? 'Đã đầy' : 'Còn ' + capacity.remainingMeals + ' phần' : 'Chưa có dữ liệu'}</span>
                {slot.isActive && capacity && !capacity.isAvailable && <span>Không đủ sức chứa</span>}
              </label>
            })}
          </div>
        </fieldset>
        {schedule.mealCount !== null && schedule.mealCount > 20 && <p role="alert">Giỏ vượt giới hạn 20 phần FOOD.</p>}
        {schedule.valid && <p role="status">Lịch nhận món hợp lệ.</p>}
      </section>
    </>
  )
}
