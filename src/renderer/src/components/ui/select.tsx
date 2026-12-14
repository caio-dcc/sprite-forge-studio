import * as React from 'react'
import { cn } from '@renderer/lib/utils'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  options: SelectOption[]
  onChange: (value: string) => void
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, onChange, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'sf-input h-9 cursor-pointer appearance-none bg-[rgba(251,251,251,0.04)] py-0 pr-8',
        className
      )}
      onChange={(e) => onChange(e.target.value)}
      {...props}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} className="bg-[#161616] text-foreground">
          {opt.label}
        </option>
      ))}
    </select>
  )
)
Select.displayName = 'Select'

export { Select }
