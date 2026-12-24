import {useId} from 'react'
import {moonAge, moonPath} from '@/ramadan/moon'

/** Вечер в Казахстане: в это время на луну и смотрят. */
const evening = (date: string) => new Date(`${date}T14:00:00Z`)
/** Сколько дней луне вечером этого дня: для объёмной луны. */
export const ageAt = (date: string) => moonAge(evening(date))
/** Луна такой, какой её видно вечером этого дня. seas: пятна морей, их видно только на крупной луне. */
export function Moon({date, seas = false, className = ''}: {date: string; seas?: boolean; className?: string}) {
  const lit = moonPath(moonAge(evening(date))), id = useId()
  return (
    <svg className={`moon ${className}`} viewBox="-12 -12 24 24" aria-hidden="true">
      <circle className="dark" r="10" />
      <path className="lit" d={lit} />
      {seas && <><clipPath id={id}><path d={lit} /></clipPath><path className="seas" clipPath={`url(#${id})`} d="M-4.600-5.200c1.800-1.600 4.400-1.400 4.900.2.500 1.700-1.300 2.300-1.700 3.700-.4 1.500-2.500 2-3.800.9-1.500-1.300-1-3.400.6-4.800zM2.600-6.100c1.300-.5 2.900.3 3.100 1.500.2 1.100-1.100 1.800-2.300 1.500-1.300-.3-2-2.500-.8-3zM-6.200 1.700c.9-.6 2.300-.1 2.500 1 .2 1.200-1.100 1.900-2 1.400-1-.5-1.400-1.800-.5-2.400zM1.300.900c1.700-.7 3.900-.1 4.300 1.600.4 1.600-1.100 2.300-2.500 2.200-1.100-.1-1.300 1.200-2.500 1C-.9 5.400-1 1.900 1.300.9z" /></>}
    </svg>
  )
}
