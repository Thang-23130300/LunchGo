import { useEffect, useMemo, useState } from 'react'
import { getPickupCapacityBatch } from '@/api'
import { calculateMealCount, isPickupDate, MAX_MEALS_PER_SLOT } from '@/features/pickup'
import type { OrderItem, Product, PickupSlot, PickupCapacity } from '@/models'

/** Trả về ngày hôm nay theo múi giờ Việt Nam, dạng YYYY-MM-DD. */
export function getTodayVN(now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** Trả về giờ:phút hiện tại theo múi giờ Việt Nam, dạng HH:MM. */
function getNowTimeVN(now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now)
}

export function usePickupSchedule(enabled: boolean, items: readonly OrderItem[], products: readonly Product[], initial?: { date: string; slotId: string }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!enabled) return
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [enabled])
  const today = getTodayVN(now)
  const [date, updateDate] = useState(() => {
    const init = initial?.date ?? today
    // Nếu giá trị khởi tạo là ngày trong quá khứ, dùng hôm nay.
    return init >= today ? init : today
  })
  const [slotId, setSlotId] = useState(initial?.slotId ?? '')
  const [revision, setRevision] = useState(0)
  const count = useMemo(() => {
    try { return { value: calculateMealCount(items, products), error: '' } }
    catch (e) { return { value: null, error: e instanceof Error ? e.message : 'Không thể tính số phần FOOD.' } }
  }, [items, products])
  const key = JSON.stringify([date, count.value, revision])
  const [result, setResult] = useState<{ key: string; slots: PickupSlot[]; capacities: PickupCapacity[]; error: string } | null>(null)

  // Ngày hợp lệ: đúng định dạng VÀ không phải ngày đã qua.
  const dateValid = isPickupDate(date) && date >= today

  useEffect(() => {
    if (!enabled || !dateValid || count.value === null) return
    const controller = new AbortController()
    const signal = controller.signal
    async function load() {
      try {
        const { slots, capacities } = await getPickupCapacityBatch(date, count.value!, signal)
        if (!signal.aborted) setResult({ key, slots, capacities, error: '' })
      } catch (e) {
        if (!signal.aborted) setResult({ key, slots: [], capacities: [], error: e instanceof Error ? e.message : 'Không thể tải lịch nhận món.' })
      }
    }
    void load()
    return () => controller.abort()
  }, [enabled, date, dateValid, count.value, key])

  const current = result?.key === key ? result : null
  const loading = enabled && dateValid && count.value !== null && !current

  // Lọc slot đã qua nếu ngày được chọn là hôm nay.
  const nowTime = getNowTimeVN(now)
  const slots = (current?.slots ?? []).map(slot => {
    if (date === today && slot.startTime <= nowTime) {
      return { ...slot, isActive: false, _pastSlot: true } as PickupSlot & { _pastSlot?: boolean }
    }
    return slot
  })

  const dateError = !dateValid ? 'Ngày nhận món phải từ hôm nay trở đi.' : ''
  const error = count.error || dateError || current?.error || ''
  const capacities = current?.capacities ?? []
  const valid = enabled && !loading && !error && count.value !== null && count.value <= MAX_MEALS_PER_SLOT && capacities.some(c => c.pickupSlotId === slotId && c.isAvailable && slots.find(s => s.id === slotId)?.isActive !== false)
  return { date, today, setDate: (value: string) => { updateDate(value); setSlotId('') }, slotId, setSlotId, mealCount: count.value, slots, capacities, loading, error, valid, retry: () => setRevision(v => v + 1) }
}
