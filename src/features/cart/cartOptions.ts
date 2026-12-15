import { optionGroups } from '@/data/optionGroups'
import { options } from '@/data/options'
import { getCustomizationProductId } from '@/data/customizationProductMap'

export function getCartOptionGroups(productId: string) {
  return optionGroups.filter(group => group.productId === getCustomizationProductId(productId))
    .map(group => ({ ...group, choices: options.filter(option => option.groupId === group.id && option.isActive) }))
    .filter(group => group.choices.length > 0)
}

export function validateCartOptions(groups: ReturnType<typeof getCartOptionGroups>, ids: string[]) {
  if (ids.some(id => !groups.some(group => group.choices.some(option => option.id === id)))) return 'Có tùy chọn không còn khả dụng.'
  for (const group of groups) {
    const count = group.choices.filter(option => ids.includes(option.id)).length
    const min = Math.max(group.minSelection, group.isRequired ? 1 : 0)
    const max = group.selectionType === 'SINGLE' ? Math.min(1, group.maxSelection) : group.maxSelection
    if (count < min) return `${group.name}: chọn ít nhất ${min} tùy chọn.`
    if (count > max) return `${group.name}: chọn tối đa ${max} tùy chọn.`
  }
  return ''
}
