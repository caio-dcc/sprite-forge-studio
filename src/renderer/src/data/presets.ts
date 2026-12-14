import type { GamePreset, RpgClassDef, WeaponFactorDef } from '@renderer/types/sprite-forge'

export const GAME_PRESETS: GamePreset[] = [
  {
    id: 'hybrid_duelyst_blasphemous2',
    label: 'Híbrido Duelyst × Blasphemous 2',
    description: 'Padrão do estúdio: windup contido, smear explosivo, hitstop marcado, recovery suave.',
    masterFps: 30,
    phaseRatio: { idle: 0.3, windup: 0.22, action: 0.28, recovery: 0.2 },
    smearTicks: [1, 2],
    hitstopTicks: [3, 5]
  },
  {
    id: 'duelyst_tactical',
    label: 'Duelyst Tático',
    description: 'Leitura tática prioritária: windup mais longo, ação curta e legível.',
    masterFps: 30,
    phaseRatio: { idle: 0.28, windup: 0.32, action: 0.22, recovery: 0.18 },
    smearTicks: [1, 2],
    hitstopTicks: [2, 4]
  },
  {
    id: 'dead_cells_snappy',
    label: 'Dead Cells Snappy',
    description: 'Tudo rápido e responsivo, hitstop curto, recovery quase instantâneo.',
    masterFps: 30,
    phaseRatio: { idle: 0.25, windup: 0.18, action: 0.35, recovery: 0.22 },
    smearTicks: [1, 1],
    hitstopTicks: [2, 3]
  },
  {
    id: 'blasphemous_heavy',
    label: 'Blasphemous Pesado',
    description: 'Peso dramático: windup longo, impacto demorado, recovery arrastado.',
    masterFps: 30,
    phaseRatio: { idle: 0.3, windup: 0.3, action: 0.22, recovery: 0.18 },
    smearTicks: [2, 3],
    hitstopTicks: [4, 6]
  },
  {
    id: 'castlevania_classic',
    label: 'Castlevania Clássico',
    description: 'Cadência rígida old-school, poucos ticks de variação entre fases.',
    masterFps: 24,
    phaseRatio: { idle: 0.3, windup: 0.25, action: 0.25, recovery: 0.2 },
    smearTicks: [1, 2],
    hitstopTicks: [2, 4]
  },
  {
    id: 'grand_chase_anime_action',
    label: 'Grand Chase Anime Action',
    description: 'Ênfase anime: windup rápido com antecipação forte, ação longa, recovery elástico.',
    masterFps: 30,
    phaseRatio: { idle: 0.22, windup: 0.2, action: 0.36, recovery: 0.22 },
    smearTicks: [1, 2],
    hitstopTicks: [3, 5]
  },
  {
    id: 'hybrid_master_30fps',
    label: 'Híbrido Master 30 FPS',
    description: 'Balanceamento neutro de referência para calibrar novos presets.',
    masterFps: 30,
    phaseRatio: { idle: 0.25, windup: 0.25, action: 0.25, recovery: 0.25 },
    smearTicks: [1, 2],
    hitstopTicks: [3, 4]
  },
  {
    id: 'sf_third_strike_60fps',
    label: 'SF3 Third Strike 60 FPS',
    description: 'Clock de 60 FPS, frames de ação ultra granulares, hitstop preciso.',
    masterFps: 60,
    phaseRatio: { idle: 0.3, windup: 0.2, action: 0.3, recovery: 0.2 },
    smearTicks: [2, 4],
    hitstopTicks: [6, 10]
  },
  {
    id: 'tactical_12fps_minimal',
    label: 'Tático Minimalista',
    description: 'Clock de 24 FPS com poucos ticks por fase, leitura econômica em grade tática.',
    masterFps: 24,
    phaseRatio: { idle: 0.32, windup: 0.22, action: 0.24, recovery: 0.22 },
    smearTicks: [1, 1],
    hitstopTicks: [2, 3]
  }
]

export const DEFAULT_PRESET_ID = 'hybrid_duelyst_blasphemous2'

export const RPG_CLASSES: RpgClassDef[] = [
  { id: 'ladino', label: 'Ladino', multiplier: 0.75 },
  { id: 'monge', label: 'Monge', multiplier: 0.8 },
  { id: 'arqueiro', label: 'Arqueiro', multiplier: 0.9 },
  { id: 'guerreiro', label: 'Guerreiro', multiplier: 1.0 },
  { id: 'bardo', label: 'Bardo', multiplier: 1.0 },
  { id: 'druida', label: 'Druida', multiplier: 1.15 },
  { id: 'paladino', label: 'Paladino', multiplier: 1.25 },
  { id: 'clerigo', label: 'Clérigo', multiplier: 1.25 },
  { id: 'berserker', label: 'Berserker', multiplier: 1.3 },
  { id: 'invocador', label: 'Invocador', multiplier: 1.35 },
  { id: 'mago', label: 'Mago', multiplier: 1.4 },
  { id: 'necromante', label: 'Necromante', multiplier: 1.45 }
]

export const WEAPON_FACTORS: WeaponFactorDef[] = [
  { id: 'light', label: 'Leve', multiplier: 0.85 },
  { id: 'medium', label: 'Média', multiplier: 1.0 },
  { id: 'heavy', label: 'Pesada', multiplier: 1.2 },
  { id: 'colossal', label: 'Colossal', multiplier: 1.35 }
]

export function getPreset(id: string): GamePreset {
  return GAME_PRESETS.find((p) => p.id === id) ?? GAME_PRESETS[0]
}

export function getRpgClass(id: string): RpgClassDef {
  return RPG_CLASSES.find((c) => c.id === id) ?? RPG_CLASSES[3]
}

export function getWeaponFactor(id: WeaponFactorDef['id']): WeaponFactorDef {
  return WEAPON_FACTORS.find((w) => w.id === id) ?? WEAPON_FACTORS[1]
}
