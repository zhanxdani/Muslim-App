'use client'
import {useEffect} from 'react'
import {Keeper} from './Keeper'
import {startUpdates} from './Updates'
export function Offline() { useEffect(startUpdates, []); return <Keeper /> }
