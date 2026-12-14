import type { AssetRecord } from '../renderer/src/types/asset'

export interface SpriteForgeApi {
  loadAssets: (category: string) => Promise<AssetRecord[]>
  saveAssets: (category: string, data: AssetRecord[]) => Promise<boolean>
}

declare global {
  interface Window {
    api: SpriteForgeApi
  }
}
