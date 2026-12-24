'use client'
import {useLayoutEffect, useState} from 'react'
import {clockNow} from '@/ui/scene/sky'
import {duaNow, type Moment} from './now'

/** Какие слова ко времени. null, пока страница не посмотрела на часы. */
export function useMoment(): Moment | null {
  const [moment, setMoment] = useState<Moment | null>(null)
  useLayoutEffect(() => {
    const look = () => { const {minute, marks} = clockNow(); setMoment(duaNow(minute, marks)) }
    look()
    const timer = setInterval(look, 30_000)
    return () => clearInterval(timer)
  }, [])
  return moment
}
