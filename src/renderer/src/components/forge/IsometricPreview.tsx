import { useEffect, useMemo, useRef, useState } from 'react'
import { FlipHorizontal, Minus, Pause, Play, Plus, SkipBack, SkipForward } from 'lucide-react'
import { Button } from '@renderer/components/ui/button'
import { Select } from '@renderer/components/ui/select'
import type { LoopMode, OnionSkinMode, SpriteForgeProject } from '@renderer/types/sprite-forge'
import {
  cleanupFrame,
  computeSheetScale,
  cropRgba,
  imageDataToRgba,
  normalizeFrameToCell,
  rgbaToImageData
} from '@renderer/utils/rgbaProcessor'

interface IsometricPreviewProps {
  project: SpriteForgeProject
  selectedFrameIndex: number
  onSelectFrame: (i: number) => void
}

const LOOP_RANGES: Record<Exclude<LoopMode, 'full'>, [number, number]> = {
  idle: [0, 5],
  combat: [6, 23],
  action: [12, 17]
}

export function IsometricPreview({ project, selectedFrameIndex, onSelectFrame }: IsometricPreviewProps): JSX.Element {
  const [playing, setPlaying] = useState(false)
  const [loopMode, setLoopMode] = useState<LoopMode>('full')
  const [flipX, setFlipX] = useState(false)
  const [onionSkin, setOnionSkin] = useState<OnionSkinMode>('off')
  const [zoom, setZoom] = useState(4)
  const [darkBg, setDarkBg] = useState(true)
  const [showTile, setShowTile] = useState(true)
  const [showBaseline, setShowBaseline] = useState(true)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const timeoutRef = useRef<number | null>(null)

  const activeFrames = useMemo(() => project.frames.filter((f) => !f.skipped), [project.frames])

  const loopRange = loopMode === 'full' ? ([0, project.frames.length - 1] as [number, number]) : LOOP_RANGES[loopMode]

  const frameImagesRef = useRef<Map<number, HTMLCanvasElement>>(new Map())

  // Fonte bruta para recortar células (sem base64 decode a cada frame)
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!project.sourceImageDataUrl) return
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      sourceCanvasRef.current = canvas
      frameImagesRef.current.clear()
    }
    img.src = project.sourceImageDataUrl
  }, [project.sourceImageDataUrl])

  function getFrameCanvas(frameIndex: number): HTMLCanvasElement | null {
    const cache = frameImagesRef.current
    if (cache.has(frameIndex)) return cache.get(frameIndex)!
    const srcCanvas = sourceCanvasRef.current
    if (!srcCanvas) return null
    const frame = project.frames[frameIndex]
    if (!frame) return null

    const ctx = srcCanvas.getContext('2d')!
    const imageData = ctx.getImageData(frame.sourceRect.x, frame.sourceRect.y, frame.sourceRect.width, frame.sourceRect.height)
    const raw = imageDataToRgba(imageData)
    const bg = project.cleanupConfig.bgColor ?? [255, 255, 255]
    const cleaned = cleanupFrame(cropRgba(raw, { x: 0, y: 0, width: raw.width, height: raw.height }), project.cleanupConfig, bg)
    const scale = computeSheetScale(project.frames.map((f) => f.sourceRect), project.cleanupConfig.targetCellSize)
    const normalized = normalizeFrameToCell(
      cleaned,
      project.cleanupConfig.targetCellSize,
      project.anchorConfig,
      frame.offsetX,
      frame.offsetY,
      scale
    )
    cache.set(frameIndex, normalized)
    return normalized
  }

  // Player: setTimeout encadeado, respeitando durationMs real e pulando skipped
  useEffect(() => {
    if (!playing) {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
      return
    }
    const frame = project.frames[selectedFrameIndex]
    if (!frame) return

    timeoutRef.current = window.setTimeout(() => {
      let next = selectedFrameIndex + 1
      if (next > loopRange[1] || next >= project.frames.length) next = loopRange[0]
      while (project.frames[next]?.skipped && next !== selectedFrameIndex) {
        next = next + 1 > loopRange[1] ? loopRange[0] : next + 1
      }
      onSelectFrame(next)
    }, frame.durationMs)

    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    }
  }, [playing, selectedFrameIndex, project.frames, loopRange, onSelectFrame])

  // Render do canvas principal
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const size = project.cleanupConfig.targetCellSize
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, size, size)

    const frame = project.frames[selectedFrameIndex]
    if (!frame) return

    function drawFrameAt(idx: number, alpha: number): void {
      const frameCanvas = getFrameCanvas(idx)
      if (!frameCanvas) return
      ctx.save()
      ctx.globalAlpha = alpha
      if (flipX) {
        ctx.translate(size, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(frameCanvas, 0, 0)
      ctx.restore()
    }

    if (onionSkin === 'previous' && selectedFrameIndex > 0) {
      drawFrameAt(selectedFrameIndex - 1, 0.3)
    } else if (onionSkin === 'anchor') {
      drawFrameAt(0, 0.3)
    }

    drawFrameAt(selectedFrameIndex, 1)

    if (showBaseline) {
      ctx.strokeStyle = 'rgba(124, 224, 255, 0.6)'
      ctx.setLineDash([4, 3])
      ctx.beginPath()
      const y = size - project.anchorConfig.bottomPaddingPx
      ctx.moveTo(0, y)
      ctx.lineTo(size, y)
      ctx.stroke()
      ctx.setLineDash([])
    }

    if (frame.hitFrame || frame.vfxTrigger) {
      ctx.save()
      ctx.globalAlpha = 0.25
      ctx.fillStyle = project.meta.boundItem.beamColor
      ctx.fillRect(0, 0, size, size)
      ctx.restore()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, selectedFrameIndex, flipX, onionSkin, showBaseline])

  const frame = project.frames[selectedFrameIndex]
  const cellSize = project.cleanupConfig.targetCellSize * zoom
  const zoomPct = Math.round(zoom * 100)

  function clampZoom(z: number): number {
    return Math.min(8, Math.max(1, Math.round(z * 2) / 2))
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={() => onSelectFrame(Math.max(0, selectedFrameIndex - 1))}>
            <SkipBack className="h-4 w-4" />
          </Button>
          <Button size="icon" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onSelectFrame(Math.min(project.frames.length - 1, selectedFrameIndex + 1))}
          >
            <SkipForward className="h-4 w-4" />
          </Button>
        </div>

        <Select
          className="w-auto min-w-[9rem] flex-none"
          options={[
            { value: 'full', label: 'Ciclo Completo' },
            { value: 'idle', label: 'Idle (L1)' },
            { value: 'combat', label: 'Combate (L2-L4)' },
            { value: 'action', label: 'Ação (L3)' }
          ]}
          value={loopMode}
          onChange={(v) => setLoopMode(v as LoopMode)}
        />

        <Button size="sm" variant={flipX ? 'default' : 'outline'} onClick={() => setFlipX((f) => !f)}>
          <FlipHorizontal className="h-3.5 w-3.5" /> Flip X
        </Button>

        <Select
          className="w-auto min-w-[10.5rem] flex-none"
          options={[
            { value: 'off', label: 'Onion Skin: Desligado' },
            { value: 'previous', label: 'Onion Skin: Anterior' },
            { value: 'anchor', label: 'Onion Skin: Âncora #1' }
          ]}
          value={onionSkin}
          onChange={(v) => setOnionSkin(v as OnionSkinMode)}
        />

        <div className="ml-auto flex items-center gap-1.5">
          <Button size="icon" variant="outline" onClick={() => setZoom((z) => clampZoom(z - 0.5))} title="Diminuir zoom">
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <input
            type="range"
            min={1}
            max={8}
            step={0.5}
            value={zoom}
            onChange={(e) => setZoom(clampZoom(Number(e.target.value)))}
            className="sf-slider w-28"
            title="Zoom do preview"
          />
          <Button size="icon" variant="outline" onClick={() => setZoom((z) => clampZoom(z + 0.5))} title="Aumentar zoom">
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <button
            type="button"
            onClick={() => setZoom(4)}
            className="w-12 flex-none text-center text-xs text-muted-foreground hover:text-foreground"
            title="Redefinir zoom (400%)"
          >
            {zoomPct}%
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2">
        <Button size="sm" variant="outline" onClick={() => setDarkBg((d) => !d)}>
          {darkBg ? 'Fundo: Arena' : 'Fundo: Transparente'}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setShowTile((t) => !t)}>
          Tile {showTile ? 'On' : 'Off'}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setShowBaseline((b) => !b)}>
          Baseline {showBaseline ? 'On' : 'Off'}
        </Button>
      </div>

      <div
        className="flex-1 overflow-auto"
        style={{
          background: darkBg
            ? '#0B0C10'
            : 'repeating-conic-gradient(#1b1d24 0% 25%, #13151C 0% 50%) 50% / 20px 20px'
        }}
      >
        <div className="flex min-h-full min-w-full items-center justify-center p-8">
          <div className="relative flex-none" style={{ width: cellSize, height: cellSize }}>
            {showTile && (
              <div
                className="absolute left-1/2 top-[88%] -translate-x-1/2 -translate-y-1/2"
                style={{
                  width: cellSize * 0.9,
                  height: cellSize * 0.45,
                  background: 'rgba(124,224,255,0.08)',
                  border: '1px solid rgba(124,224,255,0.35)',
                  clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
                }}
              />
            )}
            <canvas
              ref={canvasRef}
              style={{ width: cellSize, height: cellSize, imageRendering: 'pixelated' }}
              className="relative"
            />
          </div>
        </div>
      </div>

      {frame && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-2 text-xs text-muted-foreground">
          <span className="sf-tag">Fase: {frame.phase}</span>
          <span className="sf-tag">{frame.durationMs}ms</span>
          {frame.hitFrame && <span className="sf-tag" style={{ color: project.meta.boundItem.beamColor }}>hit</span>}
          {frame.vfxTrigger && <span className="sf-tag" style={{ color: project.meta.boundItem.beamColor }}>vfx</span>}
          <span className="sf-tag">
            FPS efetivo: {activeFrames.length > 0 ? Math.round((1000 / frame.durationMs) * 10) / 10 : 0}
          </span>
          <span className="sf-tag">
            #{selectedFrameIndex + 1} / {project.frames.length}
          </span>
        </div>
      )}
    </div>
  )
}
