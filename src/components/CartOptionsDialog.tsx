import { useEffect, useRef, useState } from 'react'
import { getCartOptionGroups, validateCartOptions } from '@/features/cart/cartOptions'

type Props = { productId: string; name: string; price: number; quantity: number; selectedIds: string[]; onSave: (ids: string[]) => void; onClose: () => void }
const money = (value: number) => new Intl.NumberFormat('vi-VN').format(value) + 'đ'

export default function CartOptionsDialog({ productId, name, price, quantity, selectedIds, onSave, onClose }: Props) {
  const groups = getCartOptionGroups(productId)
  const [ids, setIds] = useState(() => selectedIds.filter(id => groups.some(group => group.choices.some(option => option.id === id))))
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => { element?.close() } }, [])
  const error = validateCartOptions(groups, ids)
  const extra = groups.flatMap(group => group.choices).filter(option => ids.includes(option.id)).reduce((sum, option) => sum + option.additionalPrice, 0)
  return (
    <dialog ref={dialog} className="cart-options-dialog" aria-labelledby="cart-options-title" onCancel={event => { event.preventDefault(); onClose() }}>
      <h2 id="cart-options-title">Tùy chỉnh món ăn</h2>
      <p>{name} · Áp dụng cho {quantity} phần</p>
      {groups.map(group => {
        const groupIds = group.choices.map(option => option.id)
        const count = ids.filter(id => groupIds.includes(id)).length
        return <fieldset key={group.id}>
          <legend>{group.name} ({Math.max(group.minSelection, group.isRequired ? 1 : 0)}–{group.maxSelection})</legend>
          {group.selectionType === 'SINGLE' && !group.isRequired && group.minSelection === 0 && <label><input type="radio" name={group.id} checked={count === 0} onChange={() => setIds(current => current.filter(id => !groupIds.includes(id)))} /> Không chọn</label>}
          {group.choices.map(option => <label key={option.id}>
            <input type={group.selectionType === 'SINGLE' ? 'radio' : 'checkbox'} name={group.id} checked={ids.includes(option.id)} disabled={group.selectionType === 'MULTIPLE' && !ids.includes(option.id) && count >= group.maxSelection} onChange={() => setIds(current => group.selectionType === 'SINGLE' ? [...current.filter(id => !groupIds.includes(id)), option.id] : current.includes(option.id) ? current.filter(id => id !== option.id) : [...current, option.id])} />
            <span>{option.name}</span><span>{option.additionalPrice ? '+' + money(option.additionalPrice) : 'Miễn phí'}</span>
          </label>)}
        </fieldset>
      })}
      {error && <p role="status">{error}</p>}
      <p><strong>Thành tiền: {money((price + extra) * quantity)}</strong></p>
      <div className="cart-options-dialog__actions"><button type="button" className="site-button" onClick={onClose}>Hủy</button><button type="button" className="site-button site-button--primary" disabled={Boolean(error)} onClick={() => onSave(ids)}>Lưu thay đổi</button></div>
    </dialog>
  )
}
