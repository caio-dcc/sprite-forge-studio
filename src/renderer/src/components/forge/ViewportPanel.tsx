import { useState } from 'react'
import { Tabs } from '@renderer/components/ui/tabs'
import type { Rect, SpriteForgeProject } from '@renderer/types/sprite-forge'
import { IsometricPreview } from './IsometricPreview'
import { SheetGridOverlay } from './SheetGridOverlay'

interface ViewportPanelProps {
  project: SpriteForgeProject
  sourceImage: HTMLImageElement | null
  selectedFrameIndex: number
  onSelectFrame: (i: number) => void
  rects: Rect[]
  onPickColor: (color: [number, number, number]) => void
}

export function ViewportPanel({
  project,
  sourceImage,
  selectedFrameIndex,
  onSelectFrame,
  rects,
  onPickColor
}: ViewportPanelProps): JSX.Element {
  const [tab, setTab] = useState<'preview' | 'sheet'>('preview')

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <Tabs
          items={[
            { value: 'preview', label: 'Preview Isométrico Tático' },
            { value: 'sheet', label: 'Folha Original + Grid Overlay' }
          ]}
          value={tab}
          onChange={(v) => setTab(v as 'preview' | 'sheet')}
        />
      </div>
      <div className="min-h-0 flex-1">
        {tab === 'preview' ? (
          <IsometricPreview project={project} selectedFrameIndex={selectedFrameIndex} onSelectFrame={onSelectFrame} />
        ) : (
          <SheetGridOverlay
            sourceImage={sourceImage}
            rects={rects}
            rows={project.sliceConfig.mode === 'grid' ? project.sliceConfig.rows : 4}
            cols={project.sliceConfig.mode === 'grid' ? project.sliceConfig.cols : 6}
            onPickColor={onPickColor}
          />
        )}
      </div>
    </div>
  )
}
