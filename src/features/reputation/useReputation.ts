import { useMemo, useSyncExternalStore } from 'react'
import type { ReputationRecord } from '@/models/reputation'
import { getReputation, subscribeReputation } from './reputationStorage'
import { getMaxItemTypes } from './reputationRules'

export interface UseReputationResult {
  record: ReputationRecord | null
  /** Điểm hiện tại (100 nếu chưa có record). */
  score: number
  tier: ReputationRecord['tier']
  /** Có đang bị cấm mua hàng không. */
  banned: boolean
  /** Số loại món tối đa/đơn (null = không giới hạn). */
  maxItemTypes: number | null
  /** Có voucher thưởng pending không. */
  hasPendingVoucher: boolean
}

export function useReputation(userId: number | null): UseReputationResult {
  const snapshot = useSyncExternalStore(
    subscribeReputation,
    () => (userId === null ? '' : JSON.stringify(getReputation(userId))),
    () => '',
  )

  return useMemo<UseReputationResult>(() => {
    if (!snapshot) {
      return { record: null, score: 100, tier: 'diamond', banned: false, maxItemTypes: null, hasPendingVoucher: false }
    }
    try {
      const record = JSON.parse(snapshot) as ReputationRecord
      return {
        record,
        score: record.score,
        tier: record.tier,
        banned: record.banned,
        maxItemTypes: getMaxItemTypes(record.tier),
        hasPendingVoucher: false, // CartPage sẽ check trực tiếp từ getPendingVoucherGrants
      }
    } catch {
      return { record: null, score: 100, tier: 'diamond', banned: false, maxItemTypes: null, hasPendingVoucher: false }
    }
  }, [snapshot])
}
