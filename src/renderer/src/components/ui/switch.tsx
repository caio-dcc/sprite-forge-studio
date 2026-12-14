import * as React from 'react'
import { cn } from '@renderer/lib/utils'

export interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  className?: string
  id?: string
}

function Switch({ checked, onCheckedChange, className, id }: SwitchProps): JSX.Element {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn('sf-switch', checked && 'sf-switch--on', className)}
    >
      <span className="sf-switch__thumb" />
    </button>
  )
}

export { Switch }
