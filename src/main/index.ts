import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { join } from 'path'
import { promises as fs } from 'fs'

const CATEGORIES = ['personagens', 'estruturas', 'npcs', 'itens', 'skills'] as const
type Category = (typeof CATEGORIES)[number]

const isDev = !app.isPackaged

// Em desenvolvimento: <raiz do projeto>/public/assets-json
// Empacotado: pasta de recursos extras definida em electron-builder.yml (extraResources)
const assetsDir = isDev
  ? join(app.getAppPath(), 'public', 'assets-json')
  : join(process.resourcesPath, 'assets-json')

async function ensureAssetsDir(): Promise<void> {
  await fs.mkdir(assetsDir, { recursive: true })
  await Promise.all(
    CATEGORIES.map(async (category) => {
      const file = join(assetsDir, `${category}.json`)
      try {
        await fs.access(file)
      } catch {
        await fs.writeFile(file, '[]\n', 'utf-8')
      }
    })
  )
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
    backgroundColor: '#161616',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  win.once('ready-to-show', () => win.show())

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  await ensureAssetsDir()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('assets:load', async (_event, category: Category) => {
  const file = join(assetsDir, `${category}.json`)
  const raw = await fs.readFile(file, 'utf-8')
  return JSON.parse(raw)
})

ipcMain.handle('assets:save', async (_event, category: Category, data: unknown) => {
  const file = join(assetsDir, `${category}.json`)
  await fs.writeFile(file, JSON.stringify(data, null, 2) + '\n', 'utf-8')
  return true
})
