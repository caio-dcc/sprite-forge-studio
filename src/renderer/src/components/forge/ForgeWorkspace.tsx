import { useCallback, useEffect, useRef, useState } from 'react'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@renderer/components/ui/resizable'
import type { SpriteForgeProject, Rect } from '@renderer/types/sprite-forge'
import { createEmptyProject, initGridProject, slugify } from '@renderer/lib/forge-project'
import { recalcTimeline } from '@renderer/utils/timingEngine'
import { defaultGridConfig, sampleCornerBackground } from '@renderer/utils/rgbaProcessor'
import { AssetSheetPanel } from './AssetSheetPanel'
import { ViewportPanel } from './ViewportPanel'
import { TimelinePanel } from './TimelinePanel'

export function ForgeWorkspace(): JSX.Element {
  const [project, setProject] = useState<SpriteForgeProject>(() => createEmptyProject())
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null)
  const [selectedFrameIndex, setSelectedFrameIndex] = useState<number>(0)
  const [exportStatus, setExportStatus] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadImageFromSrc = useCallback((src: string) => {
    const img = new Image()
    img.onerror = () => setImportError('Não consegui abrir essa imagem. Tente um PNG, JPG ou WEBP.')
    img.onload = () => {
      setImportError(null)
      setSourceImage(img)
      setProject((prev) => {
        const withSource = { ...prev, sourceImageDataUrl: src }
        const gridCfg = withSource.sliceConfig.mode === 'grid' ? withSource.sliceConfig : defaultGridConfig()
        const initialized = initGridProject({ ...withSource, sliceConfig: gridCfg }, img.width, img.height)

        // amostra cor de fundo automaticamente a partir dos cantos
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, img.width, img.height)
        const bg = sampleCornerBackground({ width: img.width, height: img.height, data: imageData.data })

        return { ...initialized, cleanupConfig: { ...initialized.cleanupConfig, bgColor: bg } }
      })
      setSelectedFrameIndex(0)
    }
    img.src = src
  }, [])

  const handleFile = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') loadImageFromSrc(reader.result)
      }
      reader.readAsDataURL(file)
    },
    [loadImageFromSrc]
  )

  useEffect(() => {
    function onPaste(e: ClipboardEvent): void {
      const items = e.clipboardData?.items
      let handledByDom = false
      if (items) {
        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile()
            if (file) {
              handleFile(file)
              handledByDom = true
            }
            break
          }
        }
      }
      if (handledByDom) {
        e.preventDefault()
        return
      }
      // Colar texto em campos do formulário segue o comportamento normal.
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea')) return
      e.preventDefault()

      // Fallback: lê direto da área de transferência do SO via Electron.
      // Necessário porque o clipboardData do DOM às vezes não entrega a imagem
      // (ex.: prints colados do Windows, recortes do navegador, etc.).
      window.api
        ?.readClipboardImage()
        .then((dataUrl) => {
          if (dataUrl) loadImageFromSrc(dataUrl)
          else setImportError('Não há imagem na área de transferência. Copie a imagem e cole de novo.')
        })
        .catch(() => setImportError('Não consegui ler a área de transferência. Reinicie o app.'))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [handleFile, loadImageFromSrc])

  useEffect(() => {
    function onDragOver(e: DragEvent): void {
      e.preventDefault()
    }
    function onDrop(e: DragEvent): void {
      e.preventDefault()
      const file = e.dataTransfer?.files?.[0]
      if (file && file.type.startsWith('image/')) handleFile(file)
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [handleFile])

  function recalcAll(): void {
    setProject((prev) => ({ ...prev, frames: recalcTimeline({ frames: prev.frames, timing: prev.timing }) }))
  }

  function reprocessSlicing(sheetWidth: number, sheetHeight: number): void {
    setProject((prev) => initGridProject(prev, sheetWidth, sheetHeight))
  }

  function onAssetNameChange(name: string): void {
    setProject((prev) => ({ ...prev, meta: { ...prev.meta, assetName: name, slug: slugify(name) } }))
  }

  const handlePasteFromClipboard = useCallback(async () => {
    const dataUrl = await window.api?.readClipboardImage()
    if (dataUrl) {
      loadImageFromSrc(dataUrl)
    } else {
      fileInputRef.current?.click()
    }
  }, [loadImageFromSrc])

  const activeRects: Rect[] = project.frames.map((f) => f.sourceRect)

  return (
    <div className="flex h-full w-full flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFile(file)
          e.target.value = ''
        }}
      />
      {importError && (
        <div role="alert" className="border-b border-border bg-red-950 px-4 py-2 text-sm text-red-200">
          {importError}
        </div>
      )}
      <ResizablePanelGroup direction="horizontal" className="min-h-0 w-full flex-1">
        <ResizablePanel defaultSize={26} minSize={20} maxSize={38}>
          <AssetSheetPanel
            project={project}
            setProject={setProject}
            onAssetNameChange={onAssetNameChange}
            onReprocess={() => sourceImage && reprocessSlicing(sourceImage.width, sourceImage.height)}
            onRecalcAll={recalcAll}
            onPasteClick={handlePasteFromClipboard}
            onFilePickClick={() => fileInputRef.current?.click()}
            exportStatus={exportStatus}
            setExportStatus={setExportStatus}
            sourceImage={sourceImage}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={48} minSize={30}>
          <ResizablePanelGroup direction="vertical" className="h-full w-full">
            <ResizablePanel defaultSize={70} minSize={40}>
              <ViewportPanel
                project={project}
                sourceImage={sourceImage}
                selectedFrameIndex={selectedFrameIndex}
                onSelectFrame={setSelectedFrameIndex}
                rects={activeRects}
                onPickColor={(color) =>
                  setProject((prev) => ({ ...prev, cleanupConfig: { ...prev.cleanupConfig, bgColor: color } }))
                }
              />
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={30} minSize={20}>
              <TimelinePanel
                project={project}
                setProject={setProject}
                selectedFrameIndex={selectedFrameIndex}
                onSelectFrame={setSelectedFrameIndex}
              />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
