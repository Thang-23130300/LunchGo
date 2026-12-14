import { useEffect, useState } from 'react'
export type ToastMessage = { title: string; description: string; error?: boolean }
export function useActionToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3500)
    return () => window.clearTimeout(timer)
  }, [toast])
  return { toast, notify: (message: ToastMessage) => setToast({ ...message }), dismiss: () => setToast(null) }
}
