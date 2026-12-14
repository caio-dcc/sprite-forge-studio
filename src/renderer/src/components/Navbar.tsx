import { BrandMark } from './BrandMark'
import { ClockSaoPaulo } from './ClockSaoPaulo'
import { CATEGORIES, type CategoryKey } from '@renderer/lib/categories'

interface NavbarProps {
  active: CategoryKey
  onChange: (key: CategoryKey) => void
}

export function Navbar({ active, onChange }: NavbarProps): JSX.Element {
  return (
    <header className="sf-navbar">
      <div className="sf-navbar__brand">
        <BrandMark size={34} />
        <div>
          <div className="sf-navbar__title">Sprite Forge — 128-Bit Studio</div>
          <div className="sf-navbar__subtitle">Chaotic Rift · Asset CMS</div>
        </div>
      </div>

      <nav className="sf-navbar__tabs">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => onChange(c.key)}
            className={`sf-navbar__tab ${active === c.key ? 'sf-navbar__tab--active' : ''}`}
          >
            {c.label}
          </button>
        ))}
      </nav>

      <ClockSaoPaulo />
    </header>
  )
}
