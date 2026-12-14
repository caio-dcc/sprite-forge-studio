import type { AssetRecord } from '../renderer/src/types/asset'

export interface ExportSheetResult {
  canceled: boolean
  dir?: string
}

export interface SaveProjectResult {
  canceled: boolean
  filePath?: string
}

export interface SpriteForgeApi {
  loadAssets: (category: string) => Promise<AssetRecord[]>
  saveAssets: (category: string, data: AssetRecord[]) => Promise<boolean>
  exportSheet: (payload: { slug: string; pngDataUrl: string; manifest: unknown }) => Promise<ExportSheetResult>
  openPath: (targetPath: string) => Promise<boolean>
  openImageDialog: () => Promise<string | null>
  readClipboardImage: () => Promise<string | null>
  saveProject: (projectJson: string) => Promise<SaveProjectResult>
  loadProject: () => Promise<string | null>
}

declare global {
  interface Window {
    api: SpriteForgeApi
  }
}
