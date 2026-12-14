import type { Dispatch, SetStateAction } from 'react'
import { useEffect } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Button } from '@renderer/components/ui/button'
import { Select } from '@renderer/components/ui/select'
import { Switch } from '@renderer/components/ui/switch'
import type { FramePhase, SpriteForgeProject } from '@renderer/types/sprite-forge'
import { tickMs } from '@renderer/utils/timingEngine'

interface FrameInspectorProps {
  project: SpriteForgeProject
  setProject: Dispatch<SetStateAction<SpriteForgeProject>>
  frameIndex: number
}

const PHASE_OPTIONS: Array<{ value: FramePhase; label: string }> = [
  { value: 'idle', label: 'Idle' },
  { value: 'windup', label: 'Windup' },
  { value: 'active_smear', label: 'Active Smear' },
  { value: 'hitstop_particles', label: 'Hitstop Particles' },
  { value: 'recovery', label: 'Recovery' }
]

export function FrameInspector({ project, setProject, frameIndex }: FrameInspectorProps): JSX.Element {
  const frame = project.frames[frameIndex]

  function updateFrame(patch: Partial<typeof frame>): void {
    setProject((p) => ({
      ...p,
      frames: p.frames.map((f, i) => (i === frameIndex ? { ...f, ...patch } : f))
    }))
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent): void {
      if (!frame) return
      const target = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key === 'ArrowLeft') updateFrame({ offsetX: frame.offsetX - 1 })
      if (e.key === 'ArrowRight') updateFrame({ offsetX: frame.offsetX + 1 })
      if (e.key === 'ArrowUp') updateFrame({ offsetY: frame.offsetY - 1 })
      if (e.key === 'ArrowDown') updateFrame({ offsetY: frame.offsetY + 1 })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame, frameIndex])

  if (!frame) {
    return <div className="p-4 text-sm text-muted-foreground">Selecione um frame.</div>
  }

  const tick = tickMs(project.timing.masterFps)

  function nudgeDuration(delta: number): void {
    updateFrame({ durationMs: Math.max(1, Math.round(frame.durationMs + delta * tick)) })
  }

  function nudgeOffset(axis: 'offsetX' | 'offsetY', delta: number): void {
    updateFrame({ [axis]: frame[axis] + delta })
  }

  return (
    <div className="p-4">
      <div className="sf-eyebrow">Inspetor · Frame #{frameIndex + 1}</div>

      <label className="sf-field-label">Duração ({tick.toFixed(2)}ms/tick)</label>
      <div className="flex items-center gap-2">
        <Button size="icon" variant="outline" onClick={() => nudgeDuration(-1)}>
          <Minus className="h-3.5 w-3.5" />
        </Button>
        <span className="min-w-[64px] text-center text-sm">{frame.durationMs}ms</span>
        <Button size="icon" variant="outline" onClick={() => nudgeDuration(1)}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>

      <label className="sf-field-label mt-4 block">Fase</label>
      <Select options={PHASE_OPTIONS} value={frame.phase} onChange={(v) => updateFrame({ phase: v as FramePhase })} />

      <div className="mt-4 flex items-center justify-between">
        <span className="sf-field-label mb-0">Hit Frame</span>
        <Switch checked={frame.hitFrame} onCheckedChange={(v) => updateFrame({ hitFrame: v })} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="sf-field-label mb-0">VFX Trigger</span>
        <Switch checked={frame.vfxTrigger} onCheckedChange={(v) => updateFrame({ vfxTrigger: v })} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="sf-field-label mb-0">Pular Frame (skipped)</span>
        <Switch checked={frame.skipped} onCheckedChange={(v) => updateFrame({ skipped: v })} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="sf-field-label mb-0">Travar (locked)</span>
        <Switch checked={frame.locked} onCheckedChange={(v) => updateFrame({ locked: v })} />
      </div>

      <label className="sf-field-label mt-5 block">Nudge de Posição (±1px, ou setas)</label>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">X</span>
          <Button size="icon" variant="outline" onClick={() => nudgeOffset('offsetX', -1)}>
            <Minus className="h-3 w-3" />
          </Button>
          <span className="min-w-[24px] text-center text-xs">{frame.offsetX}</span>
          <Button size="icon" variant="outline" onClick={() => nudgeOffset('offsetX', 1)}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Y</span>
          <Button size="icon" variant="outline" onClick={() => nudgeOffset('offsetY', -1)}>
            <Minus className="h-3 w-3" />
          </Button>
          <span className="min-w-[24px] text-center text-xs">{frame.offsetY}</span>
          <Button size="icon" variant="outline" onClick={() => nudgeOffset('offsetY', 1)}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <div className="mt-5 flex gap-2">
        <Button
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={() =>
            setProject((p) => {
              const dup = { ...frame, sourceIndex: frame.sourceIndex }
              const next = [...p.frames]
              next.splice(frameIndex + 1, 0, dup)
              return { ...p, frames: next }
            })
          }
        >
          Duplicar
        </Button>
      </div>
    </div>
  )
}
