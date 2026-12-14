import type { Dispatch, SetStateAction } from 'react'
import type { FramePhase, SpriteForgeProject } from '@renderer/types/sprite-forge'
import { FrameInspector } from './FrameInspector'

interface TimelinePanelProps {
  project: SpriteForgeProject
  setProject: Dispatch<SetStateAction<SpriteForgeProject>>
  selectedFrameIndex: number
  onSelectFrame: (i: number) => void
}

const PHASE_COLORS: Record<FramePhase, string> = {
  idle: '#5B9BFF',
  windup: '#F2C94C',
  active_smear: '#B066FF',
  hitstop_particles: '#FF6B81',
  recovery: '#4CD9A0'
}

export function TimelinePanel({ project, setProject, selectedFrameIndex, onSelectFrame }: TimelinePanelProps): JSX.Element {
  if (project.frames.length === 0) {
    return (
      <div className="flex h-full items-center justify-center border-t border-border text-sm text-muted-foreground">
        Nenhum frame carregado ainda.
      </div>
    )
  }

  return (
    <div className="flex h-full border-t border-border">
      <div className="flex-1 overflow-x-auto p-3">
        <div className="flex gap-1.5">
          {project.frames.map((frame, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSelectFrame(i)}
              className="sf-frame-chip"
              style={{
                borderColor: i === selectedFrameIndex ? '#FBFBFB' : PHASE_COLORS[frame.phase],
                opacity: frame.skipped ? 0.35 : 1
              }}
              title={`#${i + 1} · ${frame.phase} · ${frame.durationMs}ms`}
            >
              <div className="sf-frame-chip__badge" style={{ background: PHASE_COLORS[frame.phase] }}>
                {i + 1}
              </div>
              <div className="sf-frame-chip__ms">{frame.durationMs}ms</div>
              <div className="sf-frame-chip__icons">
                {frame.hitFrame && <span title="hitFrame">●</span>}
                {frame.vfxTrigger && <span title="vfxTrigger">✦</span>}
                {frame.locked && <span title="locked">🔒</span>}
                {frame.skipped && <span title="skipped">⏭</span>}
              </div>
            </button>
          ))}
        </div>
      </div>
      <div className="w-72 shrink-0 overflow-y-auto border-l border-border">
        <FrameInspector
          project={project}
          setProject={setProject}
          frameIndex={selectedFrameIndex}
        />
      </div>
    </div>
  )
}
