import type { AssetRecord } from '@renderer/types/asset'
import type { CategoryKey } from './categories'

export async function loadAssets(category: CategoryKey): Promise<AssetRecord[]> {
  return window.api.loadAssets(category)
}

export async function saveAssets(category: CategoryKey, data: AssetRecord[]): Promise<void> {
  await window.api.saveAssets(category, data)
}
