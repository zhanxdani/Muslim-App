'use client'
import {useEffect} from 'react'
import {Keeper} from './Keeper'
import {startOffline} from './Updates'
export function Offline() { useEffect(startOffline, []); return <Keeper /> }
