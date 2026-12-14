import { useEffect, useState } from 'react'
import { Navbar } from '@renderer/components/Navbar'
import { LoadingScreen } from '@renderer/components/LoadingScreen'
import { Personagens } from '@renderer/pages/Personagens'
import { Estruturas } from '@renderer/pages/Estruturas'
import { Npcs } from '@renderer/pages/Npcs'
import { Itens } from '@renderer/pages/Itens'
import { Skills } from '@renderer/pages/Skills'
import { ForgeWorkspace } from '@renderer/components/forge/ForgeWorkspace'
import type { CategoryKey } from '@renderer/lib/categories'

const PAGES: Record<CategoryKey, () => JSX.Element> = {
  forge: ForgeWorkspace,
  personagens: Personagens,
  estruturas: Estruturas,
  npcs: Npcs,
  itens: Itens,
  skills: Skills
}

export default function App(): JSX.Element {
  const [active, setActive] = useState<CategoryKey>('forge')
  const [loading, setLoading] = useState(true)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const minDuration = new Promise((resolve) => setTimeout(resolve, 1200))
    minDuration.then(() => {
      setFading(true)
      setTimeout(() => setLoading(false), 420)
    })
  }, [])

  const Page = PAGES[active]

  return (
    <div className="sf-app">
      {loading && <LoadingScreen fading={fading} />}
      <Navbar active={active} onChange={setActive} />
      <main className="sf-main">
        <Page />
      </main>
    </div>
  )
}
