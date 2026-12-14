import { app, BrowserWindow, clipboard, dialog, ipcMain, shell } from 'electron'
import { exec } from 'child_process'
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

let isBuilding = false

// Ctrl+R: roda `npm run build` e, se der certo, recarrega a janela.
function runBuild(win: BrowserWindow): void {
  if (isBuilding) return
  isBuilding = true
  win.setTitle('Sprite Forge — rodando build…')
  win.setProgressBar(2) // barra indeterminada na barra de tarefas

  // O `npm run dev` injeta variáveis de desenvolvimento que não podem vazar para o build.
  const env: Record<string, string | undefined> = { ...process.env, NODE_ENV: 'production' }
  delete env['ELECTRON_RENDERER_URL']

  exec(
    'npm run build',
    { cwd: app.getAppPath(), env, windowsHide: true, maxBuffer: 10 * 1024 * 1024 },
    (error, stdout, stderr) => {
      isBuilding = false
      if (win.isDestroyed()) return
      win.setProgressBar(-1)

      if (error) {
        win.setTitle('Sprite Forge — o build falhou')
        dialog.showMessageBox(win, {
          type: 'error',
          message: 'O build falhou. A tela não foi recarregada.',
          detail: (stderr || stdout || error.message).slice(-2000)
        })
        return
      }

      const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      win.webContents.once('did-finish-load', () => win.setTitle(`Sprite Forge — build concluído às ${time}`))
      win.webContents.reloadIgnoringCache()
    }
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

  // Só em desenvolvimento: o app empacotado não tem código-fonte para compilar.
  if (isDev) {
    win.webContents.on('before-input-event', (event, input) => {
      const isCtrlR = (input.control || input.meta) && !input.shift && !input.alt && input.key.toLowerCase() === 'r'
      if (input.type !== 'keyDown' || !isCtrlR) return
      event.preventDefault() // substitui o "recarregar" padrão do Electron
      runBuild(win)
    })
  }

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

interface ExportSheetPayload {
  slug: string
  pngDataUrl: string
  manifest: unknown
}

ipcMain.handle('forge:exportSheet', async (_event, payload: ExportSheetPayload) => {
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const pickResult = await dialog.showOpenDialog(win!, {
    title: 'Escolha a pasta de destino',
    properties: ['openDirectory', 'createDirectory']
  })
  if (pickResult.canceled || pickResult.filePaths.length === 0) {
    return { canceled: true }
  }
  const dir = pickResult.filePaths[0]
  const base64 = payload.pngDataUrl.replace(/^data:image\/png;base64,/, '')
  const pngPath = join(dir, `${payload.slug}_sheet.png`)
  const manifestPath = join(dir, `${payload.slug}_manifest.json`)

  await fs.writeFile(pngPath, Buffer.from(base64, 'base64'))
  await fs.writeFile(manifestPath, JSON.stringify(payload.manifest, null, 2) + '\n', 'utf-8')

  return { canceled: false, dir }
})

ipcMain.handle('forge:openPath', async (_event, targetPath: string) => {
  await shell.openPath(targetPath)
  return true
})

ipcMain.handle('forge:openImageDialog', async () => {
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const result = await dialog.showOpenDialog(win!, {
    title: 'Importar spritesheet',
    properties: ['openFile'],
    filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }]
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const filePath = result.filePaths[0]
  const buffer = await fs.readFile(filePath)
  const ext = filePath.split('.').pop()?.toLowerCase() ?? 'png'
  const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png'
  return `data:${mime};base64,${buffer.toString('base64')}`
})

ipcMain.handle('forge:saveProject', async (_event, projectJson: string) => {
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const result = await dialog.showSaveDialog(win!, {
    title: 'Salvar Projeto do Estúdio',
    filters: [{ name: 'Sprite Forge Project', extensions: ['sforge.json'] }],
    defaultPath: 'projeto.sforge.json'
  })
  if (result.canceled || !result.filePath) return { canceled: true }
  await fs.writeFile(result.filePath, projectJson, 'utf-8')
  return { canceled: false, filePath: result.filePath }
})

ipcMain.handle('forge:readClipboardImage', async () => {
  const img = clipboard.readImage()
  if (img.isEmpty()) return null
  return img.toDataURL()
})

ipcMain.handle('forge:loadProject', async () => {
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const result = await dialog.showOpenDialog(win!, {
    title: 'Carregar Projeto do Estúdio',
    properties: ['openFile'],
    filters: [{ name: 'Sprite Forge Project', extensions: ['json'] }]
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const raw = await fs.readFile(result.filePaths[0], 'utf-8')
  return raw
})
