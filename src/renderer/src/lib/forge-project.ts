import type {
  FrameData,
  Rect,
  SegmentKey,
  SpriteForgeProject
} from '@renderer/types/sprite-forge'
import {
  computeGridRects,
  defaultAnchorConfig,
  defaultCleanupConfig,
  defaultGridConfig
} from '@renderer/utils/rgbaProcessor'
import { phaseForRowIndex, recalcTimeline, segmentRangesFor24 } from '@renderer/utils/timingEngine'
import { DEFAULT_PRESET_ID } from '@renderer/data/presets'

export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'asset'
}

export function createEmptyProject(): SpriteForgeProject {
  const gridConfig = defaultGridConfig()
  return {
    schemaVersion: 1,
    meta: {
      assetName: '',
      slug: 'asset',
      category: 'character',
      origin: '',
      rpgClassId: 'guerreiro',
      weaponFactorId: 'medium',
      cameraMode: 'isometric_tactical',
      boundItem: { skillName: '', beamColor: '#7CE0FF', damage: 0, range: 0, apCost: 0 },
      combatStats: { hp: 0, attack: 0, defense: 0, speed: 0 }
    },
    sourceImageDataUrl: null,
    sheetWidth: 0,
    sheetHeight: 0,
    sliceConfig: gridConfig,
    cleanupConfig: defaultCleanupConfig(),
    anchorConfig: defaultAnchorConfig(),
    timing: {
      masterFps: 30,
      presetId: DEFAULT_PRESET_ID,
      rpgClassId: 'guerreiro',
      weaponFactorId: 'medium'
    },
    frames: [],
    segments: segmentRangesFor24()
  }
}

/** Monta os frames a partir dos rects de grade, com fase inferida pela linha. */
export function buildFramesFromGridRects(rects: Rect[], cols: number, rows: number): FrameData[] {
  return rects.map((rect, i) => {
    const row = Math.floor(i / cols)
    const col = i % cols
    const { phase } = phaseForRowIndex(row, rows)
    return {
      index: i,
      sourceIndex: i,
      col,
      row,
      sourceRect: rect,
      durationMs: 100,
      phase,
      hitFrame: false,
      vfxTrigger: false,
      offsetX: 0,
      offsetY: 0,
      skipped: false,
      locked: false
    }
  })
}

export function buildSegmentsFromFrames(frames: FrameData[], cols: number, rows: number): Record<SegmentKey, [number, number]> {
  if (cols === 6 && rows === 4) return segmentRangesFor24()

  const segs: Record<SegmentKey, [number, number]> = {
    idle: [0, -1],
    windup: [0, -1],
    action: [0, -1],
    recovery: [0, -1]
  }
  const order: SegmentKey[] = ['idle', 'windup', 'action', 'recovery']
  for (const seg of order) {
    const phaseMatch = seg === 'action' ? ['active_smear', 'hitstop_particles'] : [segToPhase(seg)]
    const indices = frames
      .map((f, i) => ({ f, i }))
      .filter(({ f }) => phaseMatch.includes(f.phase))
      .map(({ i }) => i)
    if (indices.length > 0) {
      segs[seg] = [Math.min(...indices), Math.max(...indices)]
    }
  }
  return segs
}

function segToPhase(seg: SegmentKey): string {
  if (seg === 'idle') return 'idle'
  if (seg === 'windup') return 'windup'
  if (seg === 'recovery') return 'recovery'
  return 'active_smear'
}

export function initGridProject(project: SpriteForgeProject, sheetWidth: number, sheetHeight: number): SpriteForgeProject {
  const gridConfig = project.sliceConfig.mode === 'grid' ? project.sliceConfig : defaultGridConfig()
  const rects = computeGridRects(sheetWidth, sheetHeight, gridConfig)
  const frames = buildFramesFromGridRects(rects, gridConfig.cols, gridConfig.rows)
  const segments = buildSegmentsFromFrames(frames, gridConfig.cols, gridConfig.rows)
  const recalculated = recalcTimeline({ frames, timing: project.timing })
  return { ...project, sheetWidth, sheetHeight, sliceConfig: gridConfig, frames: recalculated, segments }
}
