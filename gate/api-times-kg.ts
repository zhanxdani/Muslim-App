import {node} from './node'
import {kgTimes} from './times-kg'

/** /api/times-kg на Vercel. */
export default node(kgTimes())
