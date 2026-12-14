interface BrandMarkProps {
  size?: number
  animated?: boolean
  className?: string
}

export function BrandMark({ size = 40, animated = false, className }: BrandMarkProps): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label="Sprite Forge"
    >
      <polygon
        points="50,4 93,27 93,73 50,96 7,73 7,27"
        fill="none"
        stroke="#FBFBFB"
        strokeWidth="3"
        strokeLinejoin="round"
        className={animated ? 'sf-mark-hex' : undefined}
      />
      <polygon
        points="50,30 70,50 50,70 30,50"
        fill="#FBFBFB"
        className={animated ? 'sf-mark-core' : undefined}
      />
    </svg>
  )
}
