import type {MetadataRoute} from 'next'
import {config} from '@/config'
export const dynamic = 'force-static'
export default (): MetadataRoute.Robots => ({rules: {userAgent: '*', ...(config.mode === 'public' ? {allow: '/'} : {disallow: '/'})}})
