import * as React from 'react'
import { cn } from '@renderer/lib/utils'

export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: number
  onValueChange: (value: number) => void
}

const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ className, value, onValueChange, ...props }, ref) => (
    <input
      ref={ref}
      type="range"
      value={value}
      onChange={(e) => onValueChange(Number(e.target.value))}
      className={cn('sf-slider', className)}
      {...props}
    />
  )
)
Slider.displayName = 'Slider'

export { Slider }
