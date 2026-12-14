import * as React from 'react'
import { cn } from '@renderer/lib/utils'

export interface TabItem {
  value: string
  label: string
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange: (value: string) => void
  className?: string
}

function Tabs({ items, value, onChange, className }: TabsProps): JSX.Element {
  return (
    <div className={cn('sf-tabs', className)}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          onClick={() => onChange(item.value)}
          className={cn('sf-tabs__tab', value === item.value && 'sf-tabs__tab--active')}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

export { Tabs }
