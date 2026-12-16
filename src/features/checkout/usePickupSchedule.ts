import { useEffect, useMemo, useState } from 'react'
import { getPickupSlots, getPickupRules, getPickupCapacity } from '@/api'
import { calculateMealCount, isPickupDate, MAX_MEALS_PER_SLOT } from '@/features/pickup'
import type { OrderItem, Product, PickupSlot, PickupCapacity } from '@/models'

export function usePickupSchedule(enabled: boolean, items: readonly OrderItem[], products: readonly Product[], initial?: { date: string; slotId: string }) {
  const [date, updateDate] = useState(() => initial?.date ?? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()))
  const [slotId, setSlotId] = useState(initial?.slotId ?? '')
  const [revision, setRevision] = useState(0)
  const count = useMemo(() => {
    try { return { value: calculateMealCount(items, products), error: '' } }
    catch (e) { return { value: null, error: e instanceof Error ? e.message : 'Không thể tính số phần FOOD.' } }
  }, [items, products])
  const key = JSON.stringify([date, count.value, revision])
  const [result, setResult] = useState<{ key: string; slots: PickupSlot[]; capacities: PickupCapacity[]; error: string } | null>(null)
  const dateValid = isPickupDate(date)
  useEffect(() => {
    if (!enabled || !dateValid || count.value === null) return
    const controller = new AbortController()
    const requested = count.value
    const signal = controller.signal
    async function load() {
      try {
        const [slots] = await Promise.all([getPickupSlots(signal), getPickupRules(signal)])
        const capacities = await Promise.all(slots.filter(s => s.isActive).map(s => getPickupCapacity(date, s.id, requested, signal)))
        if (!signal.aborted) setResult({ key, slots: [...slots].sort((a,b) => a.startTime.localeCompare(b.startTime)), capacities, error: '' })
      } catch (e) {
        if (!signal.aborted) setResult({ key, slots: [], capacities: [], error: e instanceof Error ? e.message : 'Không thể tải lịch nhận món.' })
      }
    }
    void load()
    return () => controller.abort()
  }, [enabled, date, dateValid, count.value, key])
  const current = result?.key === key ? result : null
  const loading = enabled && dateValid && count.value !== null && !current
  const error = count.error || (!dateValid ? 'Ngày nhận món không hợp lệ.' : current?.error || '')
  const capacities = current?.capacities ?? []
  const valid = enabled && !loading && !error && count.value !== null && count.value <= MAX_MEALS_PER_SLOT && capacities.some(c => c.pickupSlotId === slotId && c.isAvailable)
  return { date, setDate: (value: string) => { updateDate(value); setSlotId('') }, slotId, setSlotId, mealCount: count.value, slots: current?.slots ?? [], capacities, loading, error, valid, retry: () => setRevision(v => v + 1) }
}
