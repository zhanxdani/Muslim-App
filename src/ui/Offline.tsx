'use client'
import {useEffect} from 'react'
import {startOffline} from './Updates'
export function Offline() { useEffect(startOffline, []); return null }
