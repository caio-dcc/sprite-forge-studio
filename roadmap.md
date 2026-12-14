# Roadmap — Sprite Forge Studio (Electron)

## Já implementado nesta entrega

- Boilerplate Electron + `electron-vite` + React + TypeScript + Tailwind, com componentes
  escritos no padrão shadcn/ui (`cva`, `Slot`, `forwardRef`) usando a identidade visual já
  definida no Design (fundo `#161616`, texto `#FBFBFB`, Cinzel para títulos, Inter para o resto).
- Tela de loading com marca animada em SVG (desenho do hexágono + pulso do núcleo).
- Navbar com relógio ao vivo de São Paulo (`America/Sao_Paulo`, atualiza a cada segundo) e as
  5 abas: Personagens, Estruturas, NPCs, Itens, Skills.
- **As divisões do primeiro layout (duas colunas de 50% + uma faixa inferior de 30%) agora são
  redimensionáveis**, usando `react-resizable-panels` por trás do componente `Resizable*`
  (padrão shadcn), em `src/renderer/src/components/ui/resizable.tsx`. Cada aba usa esse mesmo
  layout em `CategoryWorkspace.tsx`.
- Persistência simples em arquivos `.json`, um por categoria, dentro de `public/assets-json/`
  (lidos e escritos pelo processo principal do Electron via IPC — `assets:load` / `assets:save`).
- Ícone **placeholder** (`build/icon.svg` / `build/icon.png`) — ver seção abaixo para trocar pela
  arte final.

## Pendências conhecidas

1. **Trocar o ícone placeholder.** Quando a imagem de referência for enviada: gerar um PNG
   quadrado (idealmente 1024×1024) a partir dela e substituir `build/icon.png`. O
   `electron-builder` converte automaticamente para `.ico` (Windows) / `.icns` (macOS) a partir
   desse único arquivo ao empacotar — não é preciso gerar os formatos manualmente.
2. **Tamanho dos painéis não é salvo entre sessões.** O redimensionamento já funciona, mas o
   tamanho escolhido pelo usuário se perde ao reabrir o app. Próximo passo: persistir
   `defaultSize` de cada painel em `localStorage` (ou futuramente por usuário, no Supabase).
3. **Esquema específico por categoria.** Hoje Personagens, Estruturas, NPCs, Itens e Skills
   compartilham o mesmo formato genérico de registro (`nome`, `tags`, `notas`). Falta desenhar
   os campos próprios de cada um — por exemplo, Origem Narrativa e Classes (multi-select) para
   Personagens, como já esboçado no layout de Design; dano/alcance/custo para Skills e Itens.
4. **Geração do instalador (.exe).** Este pacote entrega apenas o código-fonte (sem build nem
   `.exe` prontos). Para gerar: `npm install` → `npm run build:win`. Precisa rodar em uma máquina
   Windows ou com Wine instalado — o ambiente onde este boilerplate foi gerado não tinha acesso à
   internet nem Wine disponíveis para fazer isso aqui.
5. **Integração com Supabase.** Migrar a camada de persistência de `public/assets-json/*.json`
   para o Supabase do projeto Chaotic Rift / Sprite Forge, reaproveitando o schema já existente
   (`sprite_assets` etc.) documentado no Drive do projeto.
6. **Completar a biblioteca shadcn/ui.** Só `Button` e `Resizable` foram escritos manualmente
   seguindo o padrão shadcn até aqui. Quando houver internet no ambiente de desenvolvimento, usar
   `npx shadcn@latest add <componente>` para trazer os demais (Dialog, Select, Toast etc.) em vez
   de recriá-los à mão.

## Como rodar

Veja `README.md`.
