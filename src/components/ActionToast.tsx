import type { ToastMessage } from './useActionToast'
import '@/styles/action-toast.scss'

export default function ActionToast({ message, onClose }: { message: ToastMessage | null; onClose: () => void }) {
  if (!message) return null
  return <div className={`action-toast${message.error ? ' action-toast--error' : ''}`} role={message.error ? 'alert' : 'status'} aria-live={message.error ? 'assertive' : 'polite'}>
    <span aria-hidden="true" className="action-toast__icon">{message.error ? '!' : '✓'}</span>
    <div><strong>{message.title}</strong><p>{message.description}</p></div>
    <button type="button" aria-label="Đóng thông báo" onClick={onClose}>×</button>
  </div>
}
