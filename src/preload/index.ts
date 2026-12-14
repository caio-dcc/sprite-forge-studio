import { contextBridge, ipcRenderer } from 'electron'

const api = {
  loadAssets: (category: string) => ipcRenderer.invoke('assets:load', category),
  saveAssets: (category: string, data: unknown) => ipcRenderer.invoke('assets:save', category, data),
  exportSheet: (payload: { slug: string; pngDataUrl: string; manifest: unknown }) =>
    ipcRenderer.invoke('forge:exportSheet', payload),
  openPath: (targetPath: string) => ipcRenderer.invoke('forge:openPath', targetPath),
  openImageDialog: () => ipcRenderer.invoke('forge:openImageDialog'),
  readClipboardImage: () => ipcRenderer.invoke('forge:readClipboardImage'),
  saveProject: (projectJson: string) => ipcRenderer.invoke('forge:saveProject', projectJson),
  loadProject: () => ipcRenderer.invoke('forge:loadProject')
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-expect-error fallback usado apenas se contextIsolation estiver desligado
  window.api = api
}
