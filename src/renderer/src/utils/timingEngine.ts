import type {
  FrameData,
  FramePhase,
  MasterFps,
  SegmentKey,
  TimingState
} from '@renderer/types/sprite-forge'
import { getPreset, getRpgClass, getWeaponFactor } from '@renderer/data/presets'

export const MASTER_CLOCKS: Record<MasterFps, number> = {
  24: 1000 / 24,
  30: 1000 / 30,
  60: 1000 / 60
}

export const BENCHMARK_FRAME_MS = 86.5

export function tickMs(fps: MasterFps): number {
  return MASTER_CLOCKS[fps]
}

export function quantizeToTicks(ms: number, fps: MasterFps): number {
  const tick = tickMs(fps)
  const ticks = Math.max(1, Math.round(ms / tick))
  return ticks * tick
}

export function msToTicks(ms: number, fps: MasterFps): number {
  return Math.max(1, Math.round(ms / tickMs(fps)))
}

export function ticksToMs(ticks: number, fps: MasterFps): number {
  return Math.max(1, ticks) * tickMs(fps)
}

/** Faixa lógica (linha da folha 6x4) -> fase dominante e segmento. */
export function phaseForRowIndex(rowIndex: number, rows: number): { phase: FramePhase; segment: SegmentKey } {
  if (rows === 4) {
    if (rowIndex === 0) return { phase: 'idle', segment: 'idle' }
    if (rowIndex === 1) return { phase: 'windup', segment: 'windup' }
    if (rowIndex === 2) return { phase: 'active_smear', segment: 'action' }
    return { phase: 'recovery', segment: 'recovery' }
  }
  // grades não-4-linhas: distribui proporcionalmente em 4 blocos.
  const ratio = rowIndex / Math.max(1, rows - 1)
  if (ratio < 0.25) return { phase: 'idle', segment: 'idle' }
  if (ratio < 0.5) return { phase: 'windup', segment: 'windup' }
  if (ratio < 0.75) return { phase: 'active_smear', segment: 'action' }
  return { phase: 'recovery', segment: 'recovery' }
}

export function segmentRangesFor24(): Record<SegmentKey, [number, number]> {
  return {
    idle: [0, 5],
    windup: [6, 11],
    action: [12, 17],
    recovery: [18, 23]
  }
}

interface RecalcOptions {
  frames: FrameData[]
  timing: TimingState
}

/**
 * Recalcula durationMs de todos os frames não-locked, respeitando o preset ativo
 * (phaseRatio + ticks de smear/hitstop), escalado por classe RPG x fator de arma.
 */
export function recalcTimeline({ frames, timing }: RecalcOptions): FrameData[] {
  const preset = getPreset(timing.presetId)
  const rpgClass = getRpgClass(timing.rpgClassId)
  const weapon = getWeaponFactor(timing.weaponFactorId)
  const scale = rpgClass.multiplier * weapon.multiplier
  const fps = timing.masterFps

  const byPhaseGroup: Record<SegmentKey, FrameData[]> = { idle: [], windup: [], action: [], recovery: [] }
  for (const f of frames) {
    if (f.skipped) continue
    const seg = segmentForPhase(f.phase)
    byPhaseGroup[seg].push(f)
  }

  const next = frames.map((f) => ({ ...f }))

  for (const seg of Object.keys(byPhaseGroup) as SegmentKey[]) {
    const group = byPhaseGroup[seg]
    if (group.length === 0) continue
    assignSegmentDurations(group, seg, preset, scale, fps, next)
  }

  return next
}

function segmentForPhase(phase: FramePhase): SegmentKey {
  if (phase === 'idle') return 'idle'
  if (phase === 'windup') return 'windup'
  if (phase === 'recovery') return 'recovery'
  return 'action'
}

function assignSegmentDurations(
  group: FrameData[],
  seg: SegmentKey,
  preset: ReturnType<typeof getPreset>,
  scale: number,
  fps: MasterFps,
  next: FrameData[]
): void {
  const indexById = new Map(next.map((f, i) => [f, i]))

  if (seg === 'idle') {
    const base = quantizeToTicks(preset.phaseRatio.idle * BENCHMARK_FRAME_MS * 4, fps)
    for (const f of group) {
      if (f.locked) continue
      applyDuration(next, indexById.get(f)!, base)
    }
    return
  }

  if (seg === 'windup') {
    const base = quantizeToTicks(preset.phaseRatio.windup * BENCHMARK_FRAME_MS * 4 * scale, fps)
    group.forEach((f, i) => {
      if (f.locked) return
      // leve ease-in: segura os 2 últimos frames de tensão (duração maior)
      const isTail = i >= group.length - 2
      const ms = isTail ? base * 1.25 : base * 0.9
      applyDuration(next, indexById.get(f)!, quantizeToTicks(ms, fps))
    })
    return
  }

  if (seg === 'recovery') {
    const base = quantizeToTicks(preset.phaseRatio.recovery * BENCHMARK_FRAME_MS * 4 * scale, fps)
    for (const f of group) {
      if (f.locked) continue
      applyDuration(next, indexById.get(f)!, base)
    }
    return
  }

  // action: primeiros frames = active_smear ultra-rápido, frame central = hitstop, resto = transição curta
  const hitIdx = Math.floor(group.length / 2)
  const smearMs = ticksToMs(preset.smearTicks[0], fps)
  const hitstopMs = ticksToMs(
    Math.round((preset.hitstopTicks[0] + preset.hitstopTicks[1]) / 2),
    fps
  )
  const transitionMs = quantizeToTicks(preset.phaseRatio.action * BENCHMARK_FRAME_MS * 4 * scale * 0.4, fps)

  group.forEach((f, i) => {
    if (f.locked) return
    const idx = indexById.get(f)!
    if (i === hitIdx) {
      applyDuration(next, idx, hitstopMs)
      next[idx].hitFrame = true
      next[idx].vfxTrigger = true
    } else if (i < hitIdx) {
      applyDuration(next, idx, quantizeToTicks(smearMs, fps))
    } else {
      applyDuration(next, idx, transitionMs)
    }
  })
}

function applyDuration(frames: FrameData[], index: number, ms: number): void {
  frames[index] = { ...frames[index], durationMs: Math.max(1, Math.round(ms)) }
}

export function totalDuration(frames: FrameData[]): number {
  return frames.filter((f) => !f.skipped).reduce((sum, f) => sum + f.durationMs, 0)
}

export function effectiveFps(frames: FrameData[]): number {
  const active = frames.filter((f) => !f.skipped)
  if (active.length === 0) return 0
  const total = totalDuration(active)
  if (total === 0) return 0
  return Math.round((active.length / total) * 1000 * 10) / 10
}

export type TimingHarmony = 'synced' | 'fast' | 'heavy'

export function harmonyBadge(avgFrameMs: number): TimingHarmony {
  const delta = avgFrameMs - BENCHMARK_FRAME_MS
  if (Math.abs(delta) <= 10) return 'synced'
  return delta < 0 ? 'fast' : 'heavy'
}
