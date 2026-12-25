import {config} from '@/config'
import {LANG} from '@/i18n/lang'
import {loadContent} from './load'

/** Содержание сборки: её режим (показ или открытый сайт) и её язык. */
export const siteContent = () => loadContent(config.mode, undefined, LANG)
