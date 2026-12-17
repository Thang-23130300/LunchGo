import { useMemo, useSyncExternalStore } from 'react'
import type { ReputationRecord } from '@/models/reputation'
import {
  getReputation,
  subscribeReputation,
  getPendingVoucherGrants,
} from './reputationStorage'
import { getMaxItemTypes } from './reputationRules'
import { useOrders } from '@/features/orders/useOrders'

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
  loading: boolean
  error: string | null
  retry: () => void
}

export function useReputation(
  userId: number | null,
): UseReputationResult {
  const { loading, apiError: error, refresh: retry } = useOrders(userId)
  const snapshot = useSyncExternalStore(
    subscribeReputation,
    () => (userId === null ? '' : JSON.stringify(getReputation(userId))),
    () => '',
  )

  // Theo dõi voucher thưởng của tài khoản hiện tại.
  const voucherSnapshot = useSyncExternalStore(
    subscribeReputation,
    () =>
      userId === null
        ? ''
        : JSON.stringify(getPendingVoucherGrants(userId)),
    () => '',
  )

  return useMemo<UseReputationResult>(() => {
    const hasPendingVoucher =
      voucherSnapshot !== '' && voucherSnapshot !== '[]'
    const status = { loading, error, retry }

    if (!snapshot) {
      return {
        ...status,
        record: null,
        score: 100,
        tier: 'diamond',
        banned: false,
        maxItemTypes: null,
        hasPendingVoucher,
      }
    }

    try {
      const record = JSON.parse(snapshot) as ReputationRecord

      return {
        ...status,
        record,
        score: record.score,
        tier: record.tier,
        banned: record.banned,
        maxItemTypes: getMaxItemTypes(record.tier),
        hasPendingVoucher,
      }
    } catch {
      return {
        ...status,
        record: null,
        score: 100,
        tier: 'diamond',
        banned: false,
        maxItemTypes: null,
        hasPendingVoucher,
      }
    }
  }, [snapshot, voucherSnapshot, loading, error, retry])
}
