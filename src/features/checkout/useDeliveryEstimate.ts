import { useEffect, useState } from 'react'
import { getDeliverySettings } from '@/api'
import type { DeliverySettings } from '@/models'

export function useDeliveryEstimate(enabled: boolean) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ revision: number; settings: DeliverySettings | null; error: string } | null>(null)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    getDeliverySettings(controller.signal).then(settings => {
      if (!controller.signal.aborted) setResult({ revision, settings, error: '' })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ revision, settings: null, error: error instanceof Error ? error.message : 'Không thể tải ETA.' })
    })
    return () => controller.abort()
  }, [enabled, revision])
  const current = result?.revision === revision ? result : null
  return { settings: current?.settings ?? null, error: current?.error ?? '', loading: enabled && !current, ready: enabled && !!current?.settings && !current.error, retry: () => setRevision(v => v + 1) }
}
