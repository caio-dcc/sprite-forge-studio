import { BrandMark } from './BrandMark'

interface LoadingScreenProps {
  fading: boolean
}

export function LoadingScreen({ fading }: LoadingScreenProps): JSX.Element {
  return (
    <div className={`sf-loading ${fading ? 'sf-loading--out' : ''}`}>
      <BrandMark size={96} animated />
      <div className="sf-loading__title">SPRITE FORGE</div>
      <div className="sf-loading__subtitle">128-Bit Studio</div>
      <div className="sf-loading__bar">
        <span />
      </div>
    </div>
  )
}
