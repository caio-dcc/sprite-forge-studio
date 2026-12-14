import type {
  AnchorConfig,
  CleanupConfig,
  Rect,
  SliceConfig,
  SliceGridConfig,
  SliceIslandsConfig
} from '@renderer/types/sprite-forge'

export interface RgbaImage {
  width: number
  height: number
  data: Uint8ClampedArray // RGBA
}

export function imageDataToRgba(imageData: ImageData): RgbaImage {
  return { width: imageData.width, height: imageData.height, data: new Uint8ClampedArray(imageData.data) }
}

export function rgbaToImageData(img: RgbaImage): ImageData {
  return new ImageData(new Uint8ClampedArray(img.data), img.width, img.height)
}

function idx(x: number, y: number, width: number): number {
  return (y * width + x) * 4
}

function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  // distância euclidiana normalizada para 0-100 (max teórico ~441.67)
  return (Math.sqrt(dr * dr + dg * dg + db * db) / 441.67) * 100
}

export function sampleCornerBackground(img: RgbaImage): [number, number, number] {
  const { width, height, data } = img
  const corners: Array<[number, number]> = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1]
  ]
  let r = 0
  let g = 0
  let b = 0
  for (const [x, y] of corners) {
    const i = idx(x, y, width)
    r += data[i]
    g += data[i + 1]
    b += data[i + 2]
  }
  return [Math.round(r / 4), Math.round(g / 4), Math.round(b / 4)]
}

export function sampleColorAt(img: RgbaImage, x: number, y: number): [number, number, number] {
  const i = idx(Math.floor(x), Math.floor(y), img.width)
  return [img.data[i], img.data[i + 1], img.data[i + 2]]
}

/**
 * Flood-fill externo: percorre a partir das bordas da imagem usando BFS,
 * removendo pixels cuja distância RGB ao fundo esteja dentro da tolerância.
 * Nunca invade regiões internas não conectadas às bordas — preserva buracos
 * fechados (olhos, brilhos, mantos) que não tocam a borda externa.
 */
export function floodFillExternal(
  img: RgbaImage,
  bgColor: [number, number, number],
  tolerance: number
): RgbaImage {
  const { width, height, data } = img
  const out = new Uint8ClampedArray(data)
  const visited = new Uint8Array(width * height)
  const queue: number[] = []

  function tryEnqueue(x: number, y: number): void {
    if (x < 0 || x >= width || y < 0 || y >= height) return
    const p = y * width + x
    if (visited[p]) return
    const i = p * 4
    const dist = colorDistance(data[i], data[i + 1], data[i + 2], bgColor[0], bgColor[1], bgColor[2])
    if (dist > tolerance) return
    visited[p] = 1
    queue.push(p)
  }

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0)
    tryEnqueue(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y)
    tryEnqueue(width - 1, y)
  }

  while (queue.length > 0) {
    const p = queue.pop()!
    const x = p % width
    const y = Math.floor(p / width)
    const i = p * 4
    out[i + 3] = 0

    tryEnqueue(x + 1, y)
    tryEnqueue(x - 1, y)
    tryEnqueue(x, y + 1)
    tryEnqueue(x, y - 1)
  }

  return { width, height, data: out }
}

/**
 * Chroma Key Global: remove qualquer pixel com cor igual ao fundo dentro da
 * tolerância, independente de estar conectado à borda. Útil para buracos
 * fechados internos (entre braço e corpo) mas pode comer detalhes com a
 * mesma cor do fundo — por isso é opcional e roda após o flood-fill externo.
 */
export function chromaKeyGlobal(img: RgbaImage, bgColor: [number, number, number], tolerance: number): RgbaImage {
  const { width, height, data } = img
  const out = new Uint8ClampedArray(data)
  for (let p = 0; p < width * height; p++) {
    const i = p * 4
    if (out[i + 3] === 0) continue
    const dist = colorDistance(out[i], out[i + 1], out[i + 2], bgColor[0], bgColor[1], bgColor[2])
    if (dist <= tolerance) out[i + 3] = 0
  }
  return { width, height, data: out }
}

/**
 * Despeckle / Zero-Halo: remove pixels semitransparentes contaminados pelo
 * fundo (anti-aliasing) em até `radiusPx` de distância da região já transparente,
 * depois faz Alpha Snapping binário (0 ou 255).
 */
export function haloCleanupAndSnap(img: RgbaImage, radiusPx: number, bgColor: [number, number, number]): RgbaImage {
  const { width, height, data } = img
  let current = new Uint8ClampedArray(data)

  for (let pass = 0; pass < Math.max(0, Math.round(radiusPx)); pass++) {
    const next = new Uint8ClampedArray(current)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = idx(x, y, width)
        if (current[i + 3] === 0) continue
        const alpha = current[i + 3]
        if (alpha === 255) continue
        // pixel de borda semitransparente: se tem vizinho totalmente transparente, limpa se cor está perto do bg
        const hasTransparentNeighbor =
          getAlphaAt(current, width, height, x - 1, y) === 0 ||
          getAlphaAt(current, width, height, x + 1, y) === 0 ||
          getAlphaAt(current, width, height, x, y - 1) === 0 ||
          getAlphaAt(current, width, height, x, y + 1) === 0
        if (!hasTransparentNeighbor) continue
        const dist = colorDistance(current[i], current[i + 1], current[i + 2], bgColor[0], bgColor[1], bgColor[2])
        if (dist <= 55) {
          next[i + 3] = 0
        }
      }
    }
    current = next
  }

  // Alpha snapping binário
  const snapped = new Uint8ClampedArray(current)
  for (let p = 0; p < width * height; p++) {
    const i = p * 4
    snapped[i + 3] = snapped[i + 3] >= 128 ? 255 : 0
  }

  return { width, height, data: snapped }
}

function getAlphaAt(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): number {
  if (x < 0 || x >= width || y < 0 || y >= height) return 0
  return data[idx(x, y, width) + 3]
}

/**
 * Adiciona contorno escuro de 1px nos pixels transparentes 4-vizinhos
 * adjacentes à silhueta opaca.
 */
export function addOutline1px(img: RgbaImage, colorHex: string): RgbaImage {
  const { width, height, data } = img
  const [r, g, b] = hexToRgb(colorHex)
  const out = new Uint8ClampedArray(data)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y, width)
      if (data[i + 3] !== 0) continue
      const hasOpaqueNeighbor =
        getAlphaAt(data, width, height, x - 1, y) !== 0 ||
        getAlphaAt(data, width, height, x + 1, y) !== 0 ||
        getAlphaAt(data, width, height, x, y - 1) !== 0 ||
        getAlphaAt(data, width, height, x, y + 1) !== 0
      if (hasOpaqueNeighbor) {
        out[i] = r
        out[i + 1] = g
        out[i + 2] = b
        out[i + 3] = 255
      }
    }
  }

  return { width, height, data: out }
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.substring(0, 2), 16)
  const g = parseInt(clean.substring(2, 4), 16)
  const b = parseInt(clean.substring(4, 6), 16)
  return [r || 0, g || 0, b || 0]
}

export function rectForCell(
  col: number,
  row: number,
  cellWidth: number,
  cellHeight: number,
  cfg: SliceGridConfig
): Rect {
  return {
    x: cfg.paddingX + col * (cellWidth + cfg.gapX),
    y: cfg.paddingY + row * (cellHeight + cfg.gapY),
    width: cellWidth,
    height: cellHeight
  }
}

export function computeGridRects(sheetWidth: number, sheetHeight: number, cfg: SliceGridConfig): Rect[] {
  const usableW = sheetWidth - cfg.paddingX * 2 - cfg.gapX * (cfg.cols - 1)
  const usableH = sheetHeight - cfg.paddingY * 2 - cfg.gapY * (cfg.rows - 1)
  const cellWidth = Math.floor(usableW / cfg.cols)
  const cellHeight = Math.floor(usableH / cfg.rows)
  const rects: Rect[] = []
  for (let row = 0; row < cfg.rows; row++) {
    for (let col = 0; col < cfg.cols; col++) {
      rects.push(rectForCell(col, row, cellWidth, cellHeight, cfg))
    }
  }
  return rects
}

export interface DetectedIsland {
  rect: Rect
  col: number
  row: number
}

/**
 * Connected Components (BFS) sobre pixels opacos para detectar ilhas de
 * sprites soltos sem grade rígida. Agrupa ilhas próximas (mergeDistance),
 * filtra ruído (minIslandArea), e ordena linha-por-linha, esquerda->direita.
 */
export function detectIslands(img: RgbaImage, cfg: SliceIslandsConfig): DetectedIsland[] {
  const { width, height, data } = img
  const visited = new Uint8Array(width * height)
  const rawRects: Rect[] = []

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x
      if (visited[p]) continue
      const alpha = data[p * 4 + 3]
      if (alpha === 0) {
        visited[p] = 1
        continue
      }

      // BFS para encontrar a ilha inteira
      let minX = x
      let maxX = x
      let minY = y
      let maxY = y
      let area = 0
      const queue = [p]
      visited[p] = 1

      while (queue.length > 0) {
        const cur = queue.pop()!
        const cx = cur % width
        const cy = Math.floor(cur / width)
        area++
        if (cx < minX) minX = cx
        if (cx > maxX) maxX = cx
        if (cy < minY) minY = cy
        if (cy > maxY) maxY = cy

        const neighbors = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1]
        ]
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
          const np = ny * width + nx
          if (visited[np]) continue
          if (data[np * 4 + 3] === 0) {
            visited[np] = 1
            continue
          }
          visited[np] = 1
          queue.push(np)
        }
      }

      if (area >= cfg.minIslandArea) {
        rawRects.push({ x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
      }
    }
  }

  const merged = mergeCloseRects(rawRects, cfg.mergeDistance)
  return sortIslandsIntoGrid(merged)
}

function mergeCloseRects(rects: Rect[], distance: number): Rect[] {
  if (distance <= 0) return rects
  let changed = true
  let result = [...rects]
  while (changed) {
    changed = false
    outer: for (let i = 0; i < result.length; i++) {
      for (let j = i + 1; j < result.length; j++) {
        if (rectsWithinDistance(result[i], result[j], distance)) {
          result[i] = unionRect(result[i], result[j])
          result.splice(j, 1)
          changed = true
          break outer
        }
      }
    }
  }
  return result
}

function rectsWithinDistance(a: Rect, b: Rect, distance: number): boolean {
  const ax2 = a.x + a.width
  const ay2 = a.y + a.height
  const bx2 = b.x + b.width
  const by2 = b.y + b.height
  const dx = Math.max(a.x - bx2, b.x - ax2, 0)
  const dy = Math.max(a.y - by2, b.y - ay2, 0)
  return Math.sqrt(dx * dx + dy * dy) <= distance
}

function unionRect(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  const x2 = Math.max(a.x + a.width, b.x + b.width)
  const y2 = Math.max(a.y + a.height, b.y + b.height)
  return { x, y, width: x2 - x, height: y2 - y }
}

function sortIslandsIntoGrid(rects: Rect[]): DetectedIsland[] {
  if (rects.length === 0) return []
  const avgHeight = rects.reduce((s, r) => s + r.height, 0) / rects.length
  const rowTolerance = avgHeight * 0.5

  const sorted = [...rects].sort((a, b) => a.y - b.y)
  const rows: Rect[][] = []
  for (const rect of sorted) {
    const centerY = rect.y + rect.height / 2
    let placed = false
    for (const row of rows) {
      const rowCenterY = row[0].y + row[0].height / 2
      if (Math.abs(centerY - rowCenterY) <= rowTolerance) {
        row.push(rect)
        placed = true
        break
      }
    }
    if (!placed) rows.push([rect])
  }

  const result: DetectedIsland[] = []
  rows.forEach((row, rowIndex) => {
    row.sort((a, b) => a.x - b.x)
    row.forEach((rect, colIndex) => {
      result.push({ rect, col: colIndex, row: rowIndex })
    })
  })
  return result
}

/** Downscale pixel-perfect: mantém nearest-neighbor via canvas offscreen. */
export function downscaleToCell(
  source: HTMLCanvasElement | OffscreenCanvas,
  targetSize: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = targetSize
  canvas.height = targetSize
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(source as CanvasImageSource, 0, 0, targetSize, targetSize)
  return canvas
}

/** Encontra o maxY opaco (sola das botas) de um RgbaImage recortado. */
export function findOpaqueMaxY(img: RgbaImage): number | null {
  const { width, height, data } = img
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      if (data[idx(x, y, width) + 3] !== 0) return y
    }
  }
  return null
}

export function findOpaqueBounds(img: RgbaImage): Rect | null {
  const { width, height, data } = img
  let minX = width
  let maxX = -1
  let minY = height
  let maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[idx(x, y, width) + 3] !== 0) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
}

/**
 * Âncora horizontal "foot_median": calcula o centro X usando apenas os
 * `footRegionRatio` inferiores da altura do sprite (região de botas/pernas),
 * ignorando smears largos de armas/capas que deslocariam o centro de massa.
 */
export function anchorXForFootMedian(img: RgbaImage, bounds: Rect, footRegionRatio: number): number {
  const { width, data } = img
  const footTop = Math.floor(bounds.y + bounds.height * (1 - footRegionRatio))
  let minX = bounds.x + bounds.width
  let maxX = bounds.x
  let found = false
  for (let y = footTop; y <= bounds.y + bounds.height - 1; y++) {
    for (let x = bounds.x; x < bounds.x + bounds.width; x++) {
      if (data[idx(x, y, width) + 3] !== 0) {
        found = true
        if (x < minX) minX = x
        if (x > maxX) maxX = x
      }
    }
  }
  if (!found) return bounds.x + bounds.width / 2
  return (minX + maxX) / 2
}

export function cropRgba(img: RgbaImage, rect: Rect): RgbaImage {
  const out = new Uint8ClampedArray(rect.width * rect.height * 4)
  for (let y = 0; y < rect.height; y++) {
    for (let x = 0; x < rect.width; x++) {
      const sx = rect.x + x
      const sy = rect.y + y
      if (sx < 0 || sx >= img.width || sy < 0 || sy >= img.height) continue
      const si = idx(sx, sy, img.width)
      const di = (y * rect.width + x) * 4
      out[di] = img.data[si]
      out[di + 1] = img.data[si + 1]
      out[di + 2] = img.data[si + 2]
      out[di + 3] = img.data[si + 3]
    }
  }
  return { width: rect.width, height: rect.height, data: out }
}

export function isGridConfig(cfg: SliceConfig): cfg is SliceGridConfig {
  return cfg.mode === 'grid'
}

export function isIslandsConfig(cfg: SliceConfig): cfg is SliceIslandsConfig {
  return cfg.mode === 'islands'
}

export function defaultGridConfig(): SliceGridConfig {
  return { mode: 'grid', cols: 6, rows: 4, paddingX: 0, paddingY: 0, gapX: 0, gapY: 0 }
}

export function defaultIslandsConfig(): SliceIslandsConfig {
  return { mode: 'islands', minIslandArea: 24, mergeDistance: 6 }
}

export function defaultCleanupConfig(): CleanupConfig {
  return {
    backgroundMode: 'flood_fill',
    bgColor: null,
    tolerance: 18,
    haloCleanupPx: 1,
    outlineEnabled: false,
    outlineColor: '#111118',
    targetCellSize: 128,
    downscaleEnabled: true
  }
}

export function defaultAnchorConfig(): AnchorConfig {
  return { mode: 'foot_median', bottomPaddingPx: 6, footRegionRatio: 0.25 }
}

/**
 * Pipeline completo de limpeza para um frame já recortado (RgbaImage bruto
 * da célula/ilha): flood-fill externo -> chroma key opcional -> halo cleanup
 * + alpha snapping -> contorno opcional.
 */
export function cleanupFrame(raw: RgbaImage, cleanup: CleanupConfig, bgColor: [number, number, number]): RgbaImage {
  let result = floodFillExternal(raw, bgColor, cleanup.tolerance)
  if (cleanup.backgroundMode === 'global_chroma') {
    result = chromaKeyGlobal(result, bgColor, cleanup.tolerance)
  }
  if (cleanup.haloCleanupPx > 0) {
    result = haloCleanupAndSnap(result, cleanup.haloCleanupPx, bgColor)
  } else {
    result = haloCleanupAndSnap(result, 0, bgColor)
  }
  if (cleanup.outlineEnabled) {
    result = addOutline1px(result, cleanup.outlineColor)
  }
  return result
}

/**
 * Normaliza um frame limpo em uma célula quadrada `targetCellSize`, aplicando
 * baseline de pés (maxY opaco fixado em targetCellSize - bottomPadding) e
 * âncora horizontal (foot_median ou bbox_center) + offset manual.
 */
/**
 * Fator de escala único para o projeto inteiro: a maior célula de origem
 * (qualquer lado) cabe em `targetCellSize`. Usar um fator só mantém o
 * personagem do mesmo tamanho em todos os quadros da animação.
 */
export function computeSheetScale(sourceRects: Rect[], targetCellSize: number): number {
  let maxDim = 1
  for (const r of sourceRects) maxDim = Math.max(maxDim, r.width, r.height)
  return targetCellSize / maxDim
}

export function normalizeFrameToCell(
  cleaned: RgbaImage,
  targetCellSize: number,
  anchor: AnchorConfig,
  offsetX: number,
  offsetY: number,
  scale: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = targetCellSize
  canvas.height = targetCellSize
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false

  const bounds = findOpaqueBounds(cleaned)
  if (!bounds) return canvas

  const maxY = findOpaqueMaxY(cleaned) ?? bounds.y + bounds.height - 1
  const anchorX =
    anchor.mode === 'foot_median'
      ? anchorXForFootMedian(cleaned, bounds, anchor.footRegionRatio)
      : bounds.x + bounds.width / 2

  const srcCanvas = document.createElement('canvas')
  srcCanvas.width = cleaned.width
  srcCanvas.height = cleaned.height
  const srcCtx = srcCanvas.getContext('2d')!
  srcCtx.putImageData(rgbaToImageData(cleaned), 0, 0)

  const destBaselineY = targetCellSize - anchor.bottomPaddingPx
  const destCenterX = targetCellSize / 2

  // Coordenadas da origem multiplicadas pela escala: o personagem é reduzido
  // e ancorado nos pés/centro dentro da célula de destino.
  const drawX = destCenterX - anchorX * scale + offsetX
  const drawY = destBaselineY - maxY * scale + offsetY

  ctx.drawImage(
    srcCanvas,
    Math.round(drawX),
    Math.round(drawY),
    Math.round(cleaned.width * scale),
    Math.round(cleaned.height * scale)
  )
  return canvas
}
