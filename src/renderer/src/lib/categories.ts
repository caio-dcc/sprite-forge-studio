export const CATEGORIES = [
  { key: 'personagens', label: 'Personagens' },
  { key: 'estruturas', label: 'Estruturas' },
  { key: 'npcs', label: 'NPCs' },
  { key: 'itens', label: 'Itens' },
  { key: 'skills', label: 'Skills' }
] as const

export type CategoryKey = (typeof CATEGORIES)[number]['key']
