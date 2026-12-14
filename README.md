# Sprite Forge Studio (Electron)

Boilerplate Electron + React + TypeScript + Tailwind, componentes no padrão shadcn/ui, com a
identidade visual do projeto Sprite Forge / Chaotic Rift (fundo `#161616`, texto `#FBFBFB`,
Cinzel para títulos, Inter para o resto).

## Pré-requisitos

- Node.js 18 ou superior, instalado na sua máquina
- Conexão com a internet (para `npm install`)

## Rodar em desenvolvimento

```bash
npm install
npm run dev
```

Isso abre a janela do Electron já com hot-reload, tela de loading animada e as 5 abas
(Personagens, Estruturas, NPCs, Itens, Skills).

## Gerar o instalador Windows (.exe)

```bash
npm run build:win
```

> Gerar `.exe` a partir de Linux/macOS normalmente exige Wine instalado. O caminho mais simples
> é rodar esse comando direto em uma máquina Windows — lá o `electron-builder` gera o instalador
> sem depender de nada extra. O resultado fica em `dist/`.

## Estrutura

- `src/main` — processo principal do Electron (janela, IPC, leitura/escrita dos JSONs).
- `src/preload` — ponte segura entre o processo principal e a interface (`window.api`).
- `src/renderer` — interface em React (Navbar, relógio, páginas, componentes `ui/*` no padrão shadcn).
- `public/assets-json` — onde cada categoria (Personagens, Estruturas, NPCs, Itens, Skills) é
  salva como um array JSON (um arquivo por categoria).
- `build/icon.svg` / `build/icon.png` — ícone do app. **É um placeholder** — troque quando tiver
  a imagem de referência (veja `roadmap.md`).

## Próximos passos

Veja `roadmap.md`.
