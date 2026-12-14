import { useEffect, useState } from 'react'

export function ClockSaoPaulo(): JSX.Element {
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const time = now.toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })

  const date = now.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit'
  })

  return (
    <div className="sf-clock">
      <span className="sf-clock__dot" />
      <span className="sf-clock__time">{time}</span>
      <span className="sf-clock__date">
        {date} · São Paulo
      </span>
    </div>
  )
}
