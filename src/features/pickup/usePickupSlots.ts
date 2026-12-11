/**
 * usePickupSlots – Đọc danh sách khung giờ nhận món từ API (chỉ đọc).
 * Dùng chung cho OrdersPage / OrderDetailPage để hiển thị "thời gian nhận".
 */
import { useEffect, useState } from 'react'
import type { PickupSlot } from '@/models'
import { getPickupSlots } from '@/api'

export function usePickupSlots(): { slots: PickupSlot[]; ready: boolean } {
  const [slots, setSlots] = useState<PickupSlot[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPickupSlots()
      .then((loaded) => {
        if (cancelled) return
        setSlots(loaded)
        setReady(true)
      })
      .catch(() => {
        if (cancelled) return
        setReady(true) // Không có khung giờ vẫn cho render (hiện slotId).
      })
    return () => { cancelled = true }
  }, [])

  return { slots, ready }
}

/** Nhãn "HH:mm – HH:mm" cho slotId, fallback về id nếu không tìm thấy. */
export function formatSlotRange(slots: PickupSlot[], slotId?: string): string | null {
  if (!slotId) return null
  const slot = slots.find((candidate) => candidate.id === slotId)
  return slot ? `${slot.startTime} – ${slot.endTime}` : slotId
}
