'use client'
import {useLayoutEffect} from 'react'
import type {Times} from '../useTimes'
import {tzAt, zoneOf} from '@/times/zone'
import {paintSky, rememberSky} from './sky'

/** Держит небо в согласии с часами. Если время намаза в городе известно, запоминает его и для других страниц. */
export function useSky(times?: Times) {
  const ready = times?.state === 'ready' ? times : null, day = ready?.today, tz = ready && tzAt(zoneOf(ready.city), ready.now)
  const key = day && `${tz} ${day.fajr} ${day.sunrise} ${day.asr} ${day.maghrib} ${day.isha}`
  useLayoutEffect(() => { if (day && tz !== null) { rememberSky(day, tz); paintSky() } }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { paintSky(); const t = setInterval(paintSky, 30_000); return () => clearInterval(t) }, [])
}
export function SkyClock() { useSky(); return null }
