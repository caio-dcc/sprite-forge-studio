import { useEffect, useRef } from 'react'
import type { Rect } from '@renderer/types/sprite-forge'

const ROW_COLORS = ['#5B9BFF', '#F2C94C', '#B066FF', '#4CD9A0']

interface SheetGridOverlayProps {
  sourceImage: HTMLImageElement | null
  rects: Rect[]
  rows: number
  cols: number
  onPickColor: (color: [number, number, number]) => void
}

export function SheetGridOverlay({ sourceImage, rects, rows, cols, onPickColor }: SheetGridOverlayProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !sourceImage) return
    canvas.width = sourceImage.width
    canvas.height = sourceImage.height
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(sourceImage, 0, 0)

    rects.forEach((rect, i) => {
      const row = Math.floor(i / cols)
      const color = ROW_COLORS[row % ROW_COLORS.length]
      ctx.strokeStyle = color
      ctx.lineWidth = 1
      ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1)
      ctx.fillStyle = color
      ctx.font = '10px monospace'
      ctx.fillText(`#${i + 1}`, rect.x + 2, rect.y + 11)
    })
  }, [sourceImage, rects, cols, rows])

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>): void {
    const canvas = canvasRef.current
    if (!canvas || !sourceImage) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const x = Math.floor((e.clientX - rect.left) * scaleX)
    const y = Math.floor((e.clientY - rect.top) * scaleY)

    const probe = document.createElement('canvas')
    probe.width = sourceImage.width
    probe.height = sourceImage.height
    const ctx = probe.getContext('2d')!
    ctx.drawImage(sourceImage, 0, 0)
    const data = ctx.getImageData(x, y, 1, 1).data
    onPickColor([data[0], data[1], data[2]])
  }

  if (!sourceImage) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Importe ou cole (Ctrl+V) um spritesheet para começar.
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto p-4">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="cursor-crosshair"
        style={{ imageRendering: 'pixelated', maxWidth: 'none' }}
        title="Clique para usar o conta-gotas de cor de fundo"
      />
    </div>
  )
}
