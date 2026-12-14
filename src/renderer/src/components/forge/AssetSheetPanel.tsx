import { FolderOpen, Upload } from 'lucide-react'
import { Button } from '@renderer/components/ui/button'
import { Select } from '@renderer/components/ui/select'
import { Slider } from '@renderer/components/ui/slider'
import { Switch } from '@renderer/components/ui/switch'
import type { Dispatch, SetStateAction } from 'react'
import type { AssetCategory, SpriteForgeProject } from '@renderer/types/sprite-forge'
import { GAME_PRESETS, RPG_CLASSES, WEAPON_FACTORS } from '@renderer/data/presets'
import { recalcTimeline, BENCHMARK_FRAME_MS, harmonyBadge, totalDuration } from '@renderer/utils/timingEngine'
import { exportAsset } from '@renderer/lib/export-asset'

const CATEGORY_OPTIONS: Array<{ value: AssetCategory; label: string }> = [
  { value: 'character', label: 'Personagem' },
  { value: 'pet', label: 'Pet' },
  { value: 'structure', label: 'Estrutura' },
  { value: 'item', label: 'Item' },
  { value: 'vfx', label: 'VFX' },
  { value: 'map_tile', label: 'Tile de Mapa' }
]

interface AssetSheetPanelProps {
  project: SpriteForgeProject
  setProject: Dispatch<SetStateAction<SpriteForgeProject>>
  onAssetNameChange: (name: string) => void
  onReprocess: () => void
  onRecalcAll: () => void
  onPasteClick: () => void
  onFilePickClick: () => void
  exportStatus: string | null
  setExportStatus: (s: string | null) => void
  sourceImage: HTMLImageElement | null
}

export function AssetSheetPanel({
  project,
  setProject,
  onAssetNameChange,
  onReprocess,
  onRecalcAll,
  onPasteClick,
  onFilePickClick,
  exportStatus,
  setExportStatus,
  sourceImage
}: AssetSheetPanelProps): JSX.Element {
  const grid = project.sliceConfig.mode === 'grid' ? project.sliceConfig : null
  const avgFrameMs = project.frames.length > 0 ? totalDuration(project.frames) / project.frames.filter((f) => !f.skipped).length : 0
  const harmony = harmonyBadge(avgFrameMs || BENCHMARK_FRAME_MS)

  async function handleExport(): Promise<void> {
    if (!sourceImage) {
      setExportStatus('Importe uma folha antes de exportar.')
      return
    }
    setExportStatus('Exportando...')
    try {
      const result = await exportAsset(project, sourceImage)
      if (result.canceled) {
        setExportStatus(null)
      } else {
        setExportStatus(`Exportado em ${result.dir}`)
      }
    } catch (err) {
      setExportStatus(`Erro: ${(err as Error).message}`)
    }
  }

  return (
    <div className="h-full overflow-y-auto border-r border-border p-6">
      <div className="sf-eyebrow">Ficha do Asset</div>

      <div className="mb-4 flex gap-2">
        <Button size="sm" onClick={onPasteClick} className="flex-1" title="Lê a imagem copiada na área de transferência">
          <Upload className="h-3.5 w-3.5" /> Colar (Ctrl+V)
        </Button>
        <Button size="sm" variant="outline" onClick={onFilePickClick} title="Escolher arquivo de imagem">
          <FolderOpen className="h-3.5 w-3.5" />
        </Button>
      </div>

      <label className="sf-field-label">Nome do Asset</label>
      <input
        className="sf-input"
        value={project.meta.assetName}
        onChange={(e) => onAssetNameChange(e.target.value)}
        placeholder="Ex: Guerreiro das Sombras"
      />
      <div className="mt-1 text-[11px] text-muted-foreground">slug: {project.meta.slug}</div>

      <label className="sf-field-label mt-4 block">Categoria</label>
      <Select
        options={CATEGORY_OPTIONS}
        value={project.meta.category}
        onChange={(v) => setProject((p) => ({ ...p, meta: { ...p.meta, category: v as AssetCategory } }))}
      />

      <label className="sf-field-label mt-4 block">Origem Narrativa</label>
      <input
        className="sf-input"
        value={project.meta.origin}
        onChange={(e) => setProject((p) => ({ ...p, meta: { ...p.meta, origin: e.target.value } }))}
      />

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label className="sf-field-label">Classe RPG</label>
          <Select
            options={RPG_CLASSES.map((c) => ({ value: c.id, label: `${c.label} (${c.multiplier}x)` }))}
            value={project.meta.rpgClassId}
            onChange={(v) =>
              setProject((p) => ({
                ...p,
                meta: { ...p.meta, rpgClassId: v },
                timing: { ...p.timing, rpgClassId: v }
              }))
            }
          />
        </div>
        <div>
          <label className="sf-field-label">Fator de Arma</label>
          <Select
            options={WEAPON_FACTORS.map((w) => ({ value: w.id, label: `${w.label} (${w.multiplier}x)` }))}
            value={project.meta.weaponFactorId}
            onChange={(v) =>
              setProject((p) => ({
                ...p,
                meta: { ...p.meta, weaponFactorId: v as never },
                timing: { ...p.timing, weaponFactorId: v as never }
              }))
            }
          />
        </div>
      </div>

      <div className="sf-eyebrow mt-6">Item Vinculado</div>
      <label className="sf-field-label">Nome da Skill</label>
      <input
        className="sf-input"
        value={project.meta.boundItem.skillName}
        onChange={(e) =>
          setProject((p) => ({ ...p, meta: { ...p.meta, boundItem: { ...p.meta.boundItem, skillName: e.target.value } } }))
        }
      />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="sf-field-label">Cor do Feixe</label>
          <input
            type="color"
            className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent"
            value={project.meta.boundItem.beamColor}
            onChange={(e) =>
              setProject((p) => ({ ...p, meta: { ...p.meta, boundItem: { ...p.meta.boundItem, beamColor: e.target.value } } }))
            }
          />
        </div>
        <div>
          <label className="sf-field-label">Dano</label>
          <input
            type="number"
            className="sf-input"
            value={project.meta.boundItem.damage}
            onChange={(e) =>
              setProject((p) => ({
                ...p,
                meta: { ...p.meta, boundItem: { ...p.meta.boundItem, damage: Number(e.target.value) } }
              }))
            }
          />
        </div>
      </div>

      <div className="sf-eyebrow mt-6">Fatiamento &amp; Limpeza RGBA</div>

      <label className="sf-field-label">Modo</label>
      <Select
        options={[
          { value: 'grid', label: 'Grade' },
          { value: 'islands', label: 'Ilhas (auto-detecção)' }
        ]}
        value={project.sliceConfig.mode}
        onChange={(v) =>
          setProject((p) => ({
            ...p,
            sliceConfig:
              v === 'grid'
                ? { mode: 'grid', cols: 6, rows: 4, paddingX: 0, paddingY: 0, gapX: 0, gapY: 0 }
                : { mode: 'islands', minIslandArea: 24, mergeDistance: 6 }
          }))
        }
      />

      {grid && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className="sf-field-label">Colunas</label>
            <input
              type="number"
              min={1}
              max={16}
              className="sf-input"
              value={grid.cols}
              onChange={(e) =>
                setProject((p) =>
                  p.sliceConfig.mode === 'grid'
                    ? { ...p, sliceConfig: { ...p.sliceConfig, cols: Number(e.target.value) } }
                    : p
                )
              }
            />
          </div>
          <div>
            <label className="sf-field-label">Linhas</label>
            <input
              type="number"
              min={1}
              max={16}
              className="sf-input"
              value={grid.rows}
              onChange={(e) =>
                setProject((p) =>
                  p.sliceConfig.mode === 'grid'
                    ? { ...p, sliceConfig: { ...p.sliceConfig, rows: Number(e.target.value) } }
                    : p
                )
              }
            />
          </div>
        </div>
      )}

      <label className="sf-field-label mt-4 block">Tamanho da Célula Exportada</label>
      <Select
        options={[64, 96, 128, 192, 256].map((n) => ({ value: String(n), label: `${n}px` }))}
        value={String(project.cleanupConfig.targetCellSize)}
        onChange={(v) =>
          setProject((p) => ({ ...p, cleanupConfig: { ...p.cleanupConfig, targetCellSize: Number(v) as never } }))
        }
      />

      <label className="sf-field-label mt-4 block">Modo de Fundo</label>
      <Select
        options={[
          { value: 'flood_fill', label: 'Flood-Fill (bordas)' },
          { value: 'global_chroma', label: 'Chroma Key Global' }
        ]}
        value={project.cleanupConfig.backgroundMode}
        onChange={(v) => setProject((p) => ({ ...p, cleanupConfig: { ...p.cleanupConfig, backgroundMode: v as never } }))}
      />

      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        Cor de fundo:
        {project.cleanupConfig.bgColor && (
          <span
            className="h-4 w-4 rounded border border-border"
            style={{
              backgroundColor: `rgb(${project.cleanupConfig.bgColor[0]},${project.cleanupConfig.bgColor[1]},${project.cleanupConfig.bgColor[2]})`
            }}
          />
        )}
        <span>(use o conta-gotas na aba Folha Original)</span>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <label className="sf-field-label mb-0">Tolerância (distância RGB)</label>
          <span className="text-xs text-muted-foreground">{project.cleanupConfig.tolerance}</span>
        </div>
        <Slider
          min={0}
          max={100}
          value={project.cleanupConfig.tolerance}
          onValueChange={(v) => setProject((p) => ({ ...p, cleanupConfig: { ...p.cleanupConfig, tolerance: v } }))}
        />
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <label className="sf-field-label mb-0">Zero-Halo (px)</label>
          <span className="text-xs text-muted-foreground">{project.cleanupConfig.haloCleanupPx}</span>
        </div>
        <Slider
          min={0}
          max={2}
          value={project.cleanupConfig.haloCleanupPx}
          onValueChange={(v) => setProject((p) => ({ ...p, cleanupConfig: { ...p.cleanupConfig, haloCleanupPx: v } }))}
        />
      </div>

      <div className="mt-4 flex items-center justify-between">
        <label className="sf-field-label mb-0">Contorno 1px</label>
        <Switch
          checked={project.cleanupConfig.outlineEnabled}
          onCheckedChange={(v) => setProject((p) => ({ ...p, cleanupConfig: { ...p.cleanupConfig, outlineEnabled: v } }))}
        />
      </div>

      <label className="sf-field-label mt-4 block">Modo de Âncora</label>
      <Select
        options={[
          { value: 'foot_median', label: 'Pés/Pernas (foot_median)' },
          { value: 'bbox_center', label: 'Centro BBox' }
        ]}
        value={project.anchorConfig.mode}
        onChange={(v) => setProject((p) => ({ ...p, anchorConfig: { ...p.anchorConfig, mode: v as never } }))}
      />

      <Button className="mt-4 w-full" variant="outline" onClick={onReprocess}>
        Reprocessar
      </Button>

      <div className="sf-eyebrow mt-6">Timing</div>
      <label className="sf-field-label">Preset de Jogo</label>
      <Select
        options={GAME_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        value={project.timing.presetId}
        onChange={(v) =>
          setProject((p) => {
            const preset = GAME_PRESETS.find((g) => g.id === v)
            const timing = { ...p.timing, presetId: v, masterFps: preset?.masterFps ?? p.timing.masterFps }
            return { ...p, timing, frames: recalcTimeline({ frames: p.frames, timing }) }
          })
        }
      />

      <label className="sf-field-label mt-4 block">Clock Mestre</label>
      <Select
        options={[
          { value: '24', label: '24 FPS (41.67ms)' },
          { value: '30', label: '30 FPS (33.33ms) — padrão' },
          { value: '60', label: '60 FPS (16.67ms)' }
        ]}
        value={String(project.timing.masterFps)}
        onChange={(v) =>
          setProject((p) => {
            const timing = { ...p.timing, masterFps: Number(v) as never }
            return { ...p, timing, frames: recalcTimeline({ frames: p.frames, timing }) }
          })
        }
      />

      <div className="mt-3 flex items-center gap-2">
        <span className={`sf-badge sf-badge--${harmony}`}>{harmony}</span>
        <span className="text-[11px] text-muted-foreground">
          {avgFrameMs ? `${avgFrameMs.toFixed(1)}ms médio` : 'sem frames'} · benchmark {BENCHMARK_FRAME_MS}ms
        </span>
      </div>

      <Button className="mt-4 w-full" variant="outline" onClick={onRecalcAll}>
        Recalcular Todos
      </Button>

      <div className="sf-eyebrow mt-6">Exportação</div>
      <Button className="w-full" onClick={handleExport}>
        <FolderOpen className="h-3.5 w-3.5" /> Exportar Asset Normalizado
      </Button>
      {exportStatus && <div className="mt-2 text-[11px] text-muted-foreground">{exportStatus}</div>}
    </div>
  )
}
