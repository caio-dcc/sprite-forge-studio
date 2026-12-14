import { contextBridge, ipcRenderer } from 'electron'

const api = {
  loadAssets: (category: string) => ipcRenderer.invoke('assets:load', category),
  saveAssets: (category: string, data: unknown) => ipcRenderer.invoke('assets:save', category, data)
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
