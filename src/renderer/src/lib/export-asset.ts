import type { ExportManifest, SegmentKey, SpriteForgeProject } from '@renderer/types/sprite-forge'
import {
  cleanupFrame,
  computeSheetScale,
  cropRgba,
  imageDataToRgba,
  normalizeFrameToCell
} from '@renderer/utils/rgbaProcessor'
import { effectiveFps, tickMs, totalDuration } from '@renderer/utils/timingEngine'
import { getPreset } from '@renderer/data/presets'
import { getRpgClass, getWeaponFactor } from '@renderer/data/presets'

export interface ExportResult {
  canceled: boolean
  dir?: string
}

function sourceToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0)
  return canvas
}

export async function exportAsset(project: SpriteForgeProject, sourceImage: HTMLImageElement): Promise<ExportResult> {
  const activeFrames = project.frames.filter((f) => !f.skipped)
  if (activeFrames.length === 0) throw new Error('Nenhum frame ativo para exportar.')

  const cellSize = project.cleanupConfig.targetCellSize
  const cols = Math.min(activeFrames.length, project.sliceConfig.mode === 'grid' ? project.sliceConfig.cols : 6)
  const rows = Math.ceil(activeFrames.length / cols)

  const sheetCanvas = document.createElement('canvas')
  sheetCanvas.width = cols * cellSize
  sheetCanvas.height = rows * cellSize
  const sheetCtx = sheetCanvas.getContext('2d')!
  sheetCtx.imageSmoothingEnabled = false

  const srcCanvas = sourceToCanvas(sourceImage)
  const srcCtx = srcCanvas.getContext('2d')!
  const bg = project.cleanupConfig.bgColor ?? [255, 255, 255]
  const scale = computeSheetScale(project.frames.map((f) => f.sourceRect), cellSize)

  const exportedFrames: ExportManifest['frames'] = []

  activeFrames.forEach((frame, i) => {
    const imageData = srcCtx.getImageData(
      frame.sourceRect.x,
      frame.sourceRect.y,
      frame.sourceRect.width,
      frame.sourceRect.height
    )
    const raw = imageDataToRgba(imageData)
    const cropped = cropRgba(raw, { x: 0, y: 0, width: raw.width, height: raw.height })
    const cleaned = cleanupFrame(cropped, project.cleanupConfig, bg)
    const normalized = normalizeFrameToCell(cleaned, cellSize, project.anchorConfig, frame.offsetX, frame.offsetY, scale)

    const destCol = i % cols
    const destRow = Math.floor(i / cols)
    sheetCtx.drawImage(normalized, destCol * cellSize, destRow * cellSize)

    exportedFrames.push({
      index: i,
      sourceIndex: frame.sourceIndex,
      col: destCol,
      row: destRow,
      durationMs: frame.durationMs,
      phase: frame.phase,
      hitFrame: frame.hitFrame,
      vfxTrigger: frame.vfxTrigger,
      offsetX: frame.offsetX,
      offsetY: frame.offsetY
    })
  })

  const adjustedSegments = adjustSegmentsForSkipped(project)

  const preset = getPreset(project.timing.presetId)
  const rpgClass = getRpgClass(project.meta.rpgClassId)
  const weapon = getWeaponFactor(project.meta.weaponFactorId)

  const manifest: ExportManifest = {
    schemaVersion: 1,
    assetId: project.meta.slug,
    slug: project.meta.slug,
    category: project.meta.category,
    origin: project.meta.origin,
    rpgClass: rpgClass.id,
    weaponFactor: weapon.id,
    cameraMode: 'isometric_tactical',
    flipXSupported: true,
    boundItem: project.meta.boundItem,
    combatStats: project.meta.combatStats,
    sheet: {
      width: sheetCanvas.width,
      height: sheetCanvas.height,
      cellWidth: cellSize,
      cellHeight: cellSize,
      cols,
      rows,
      totalFrames: activeFrames.length
    },
    timing: {
      masterFps: project.timing.masterFps,
      tickMs: tickMs(project.timing.masterFps),
      presetId: preset.id,
      totalDurationMs: totalDuration(project.frames),
      avgFrameMs: totalDuration(project.frames) / activeFrames.length,
      effectiveFps: effectiveFps(project.frames)
    },
    segments: adjustedSegments,
    frames: exportedFrames
  }

  const pngDataUrl = sheetCanvas.toDataURL('image/png')
  const result = await window.api.exportSheet({
    slug: project.meta.slug,
    pngDataUrl,
    manifest
  })

  return result
}

function adjustSegmentsForSkipped(project: SpriteForgeProject): Record<SegmentKey, [number, number]> {
  const activeIndices = project.frames
    .map((f, i) => ({ f, i }))
    .filter(({ f }) => !f.skipped)
    .map(({ i }) => i)

  const remap = new Map<number, number>()
  activeIndices.forEach((origIdx, newIdx) => remap.set(origIdx, newIdx))

  const result = {} as Record<SegmentKey, [number, number]>
  for (const key of Object.keys(project.segments) as SegmentKey[]) {
    const [start, end] = project.segments[key]
    const newIndices = []
    for (let i = start; i <= end; i++) {
      if (remap.has(i)) newIndices.push(remap.get(i)!)
    }
    result[key] = newIndices.length > 0 ? [Math.min(...newIndices), Math.max(...newIndices)] : [0, -1]
  }
  return result
}
