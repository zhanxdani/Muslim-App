import {config} from '@/config'
import {t} from '@/i18n/ru'

/** Откуда аяты и перевод: так просит QuranEnc. */
export const QuranCredit = () => <p className="small"><a href={config.quran.url}>{t.quranCredit(config.quran.who, config.quran.version)}</a></p>
