// Tipos centrais do pipeline 2D isométrico tático do Sprite Forge Studio.

export type SliceMode = 'grid' | 'islands'
export type AnchorMode = 'foot_median' | 'bbox_center'
export type BackgroundMode = 'flood_fill' | 'global_chroma'
export type MasterFps = 24 | 30 | 60
export type FramePhase = 'idle' | 'windup' | 'active_smear' | 'hitstop_particles' | 'recovery'
export type SegmentKey = 'idle' | 'windup' | 'action' | 'recovery'
export type AssetCategory = 'character' | 'pet' | 'structure' | 'item' | 'vfx' | 'map_tile'
export type LoopMode = 'full' | 'idle' | 'combat' | 'action'
export type OnionSkinMode = 'off' | 'previous' | 'anchor'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface SliceGridConfig {
  mode: 'grid'
  cols: number
  rows: number
  paddingX: number
  paddingY: number
  gapX: number
  gapY: number
}

export interface SliceIslandsConfig {
  mode: 'islands'
  minIslandArea: number
  mergeDistance: number
}

export type SliceConfig = SliceGridConfig | SliceIslandsConfig

export interface CleanupConfig {
  backgroundMode: BackgroundMode
  bgColor: [number, number, number] | null
  tolerance: number // 0-100
  haloCleanupPx: number // 0-2
  outlineEnabled: boolean
  outlineColor: string // hex, padrão #111118
  targetCellSize: 64 | 96 | 128 | 192 | 256
  downscaleEnabled: boolean
}

export interface AnchorConfig {
  mode: AnchorMode
  bottomPaddingPx: number // padrão 6
  footRegionRatio: number // padrão 0.25 (25% inferior da altura)
}

export interface FrameData {
  index: number // índice final (após remoção de skipped), setado na exportação
  sourceIndex: number // índice original na folha bruta
  col: number
  row: number
  sourceRect: Rect
  durationMs: number
  phase: FramePhase
  hitFrame: boolean
  vfxTrigger: boolean
  offsetX: number
  offsetY: number
  skipped: boolean
  locked: boolean
}

export interface WeaponFactorDef {
  id: 'light' | 'medium' | 'heavy' | 'colossal'
  label: string
  multiplier: number
}

export interface RpgClassDef {
  id: string
  label: string
  multiplier: number
}

export interface PhaseRatio {
  idle: number
  windup: number
  action: number
  recovery: number
}

export interface GamePreset {
  id: string
  label: string
  description: string
  masterFps: MasterFps
  phaseRatio: PhaseRatio
  smearTicks: [number, number] // min/max ticks para active_smear
  hitstopTicks: [number, number] // min/max ticks para hitstop_particles
}

export interface BoundItem {
  skillName: string
  beamColor: string // hex
  damage: number
  range: number
  apCost: number
}

export interface CombatStats {
  hp: number
  attack: number
  defense: number
  speed: number
}

export interface TimingState {
  masterFps: MasterFps
  presetId: string
  rpgClassId: string
  weaponFactorId: WeaponFactorDef['id']
}

export interface AssetSheetMeta {
  assetName: string
  slug: string
  category: AssetCategory
  origin: string
  rpgClassId: string
  weaponFactorId: WeaponFactorDef['id']
  cameraMode: 'isometric_tactical'
  boundItem: BoundItem
  combatStats: CombatStats
}

export interface SpriteForgeProject {
  schemaVersion: 1
  meta: AssetSheetMeta
  sourceImageDataUrl: string | null
  sheetWidth: number
  sheetHeight: number
  sliceConfig: SliceConfig
  cleanupConfig: CleanupConfig
  anchorConfig: AnchorConfig
  timing: TimingState
  frames: FrameData[]
  segments: Record<SegmentKey, [number, number]>
}

export interface ExportManifest {
  schemaVersion: 1
  assetId: string
  slug: string
  category: AssetCategory
  origin: string
  rpgClass: string
  weaponFactor: string
  cameraMode: 'isometric_tactical'
  flipXSupported: true
  boundItem: BoundItem
  combatStats: CombatStats
  sheet: {
    width: number
    height: number
    cellWidth: number
    cellHeight: number
    cols: number
    rows: number
    totalFrames: number
  }
  timing: {
    masterFps: MasterFps
    tickMs: number
    presetId: string
    totalDurationMs: number
    avgFrameMs: number
    effectiveFps: number
  }
  segments: Record<SegmentKey, [number, number]>
  frames: Array<{
    index: number
    sourceIndex: number
    col: number
    row: number
    durationMs: number
    phase: FramePhase
    hitFrame: boolean
    vfxTrigger: boolean
    offsetX: number
    offsetY: number
  }>
}
