'use client'
import {useLayoutEffect} from 'react'

/** Откуда открывают уроки: «Сегодня» или «Путь». Урок закрывается туда же. После обновления страницы это «Сегодня». */
type From = '/' | '/put/'
let last: From = '/'
export const useLessonsFrom = (url: From) => useLayoutEffect(() => { last = url }, [url])
export const lessonsHome = () => last
