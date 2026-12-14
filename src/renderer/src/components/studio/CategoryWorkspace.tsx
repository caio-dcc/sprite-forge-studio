import { useEffect, useMemo, useState } from 'react'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@renderer/components/ui/resizable'
import { Button } from '@renderer/components/ui/button'
import { loadAssets, saveAssets } from '@renderer/lib/assets-api'
import type { AssetRecord } from '@renderer/types/asset'
import type { CategoryKey } from '@renderer/lib/categories'

interface CategoryWorkspaceProps {
  category: CategoryKey
  label: string
}

function emptyRecord(): AssetRecord {
  return {
    id: crypto.randomUUID(),
    name: '',
    tags: [],
    notes: '',
    updatedAt: new Date().toISOString()
  }
}

export function CategoryWorkspace({ category, label }: CategoryWorkspaceProps): JSX.Element {
  const [records, setRecords] = useState<AssetRecord[]>([])
  const [draft, setDraft] = useState<AssetRecord>(emptyRecord())
  const [tagInput, setTagInput] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    setDraft(emptyRecord())
    loadAssets(category).then((data) => {
      if (!active) return
      setRecords(data)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [category])

  async function persist(next: AssetRecord[]): Promise<void> {
    setRecords(next)
    await saveAssets(category, next)
  }

  function handleSelect(record: AssetRecord): void {
    setDraft(record)
  }

  function handleNew(): void {
    setDraft(emptyRecord())
  }

  async function handleSave(): Promise<void> {
    if (!draft.name.trim()) return
    const updated: AssetRecord = { ...draft, updatedAt: new Date().toISOString() }
    const exists = records.some((r) => r.id === updated.id)
    const next = exists ? records.map((r) => (r.id === updated.id ? updated : r)) : [...records, updated]
    await persist(next)
    setDraft(updated)
  }

  async function handleDelete(id: string): Promise<void> {
    const next = records.filter((r) => r.id !== id)
    await persist(next)
    if (draft.id === id) handleNew()
  }

  function addTag(): void {
    const t = tagInput.trim()
    if (!t) return
    if (!draft.tags.includes(t)) setDraft({ ...draft, tags: [...draft.tags, t] })
    setTagInput('')
  }

  function removeTag(t: string): void {
    setDraft({ ...draft, tags: draft.tags.filter((x) => x !== t) })
  }

  const preview = useMemo(() => JSON.stringify(draft, null, 2), [draft])
  const genero = label.toLowerCase().endsWith('a') ? 'a' : 'o'

  return (
    <ResizablePanelGroup direction="vertical" className="h-full w-full">
      <ResizablePanel defaultSize={70} minSize={40}>
        <ResizablePanelGroup direction="horizontal" className="h-full w-full">
          <ResizablePanel defaultSize={50} minSize={28}>
            <div className="h-full overflow-y-auto border-r border-border p-7">
              <div className="sf-eyebrow">Ficha · {label}</div>

              <label className="sf-field-label" htmlFor="sf-name">
                Nome
              </label>
              <input
                id="sf-name"
                className="sf-input"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder={`Nome d${genero} ${label.toLowerCase()}`}
              />

              <label className="sf-field-label mt-5 block" htmlFor="sf-tag-input">
                Tags
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {draft.tags.map((t) => (
                  <span key={t} className="sf-chip">
                    {t}
                    <button type="button" onClick={() => removeTag(t)} className="opacity-60 hover:opacity-100">
                      ×
                    </button>
                  </span>
                ))}
                <input
                  id="sf-tag-input"
                  className="sf-input-inline"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addTag()
                    }
                  }}
                  placeholder="nova tag + Enter"
                />
              </div>

              <label className="sf-field-label mt-5 block" htmlFor="sf-notes">
                Notas
              </label>
              <textarea
                id="sf-notes"
                className="sf-input min-h-[140px] resize-y"
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />

              <div className="mt-6 flex gap-2">
                <Button onClick={handleSave}>Salvar</Button>
                <Button variant="outline" onClick={handleNew}>
                  Novo
                </Button>
              </div>
            </div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={50} minSize={28}>
            <div className="h-full overflow-y-auto p-7">
              <div className="flex items-center justify-between">
                <div className="sf-eyebrow mb-0">Pré-visualização</div>
                <span className="sf-tag">{loading ? '…' : `${records.length} registro(s)`}</span>
              </div>
              <pre className="sf-json">{preview}</pre>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize={30} minSize={16}>
        <div className="flex h-full flex-col gap-3 border-t border-border bg-background p-5">
          <div className="sf-eyebrow mb-0">Todos os Registros</div>
          <div className="flex flex-1 gap-3 overflow-x-auto">
            {records.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelect(r)}
                className={`sf-record-card ${r.id === draft.id ? 'sf-record-card--active' : ''}`}
              >
                <div className="truncate text-sm font-semibold">{r.name || 'Sem nome'}</div>
                <div className="mt-1 text-[11px] text-muted-foreground">{r.tags.length} tag(s)</div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(r.id)
                  }}
                  className="sf-record-card__delete"
                >
                  excluir
                </button>
              </button>
            ))}
            <button type="button" onClick={handleNew} className="sf-record-card sf-record-card--new">
              + Novo
            </button>
          </div>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
