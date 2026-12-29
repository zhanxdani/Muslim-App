import {node} from './node'
import {off, real} from './telegram'

/** /api/access на Vercel: просьба о доступе и ответ на неё. */
export default node(real.ready ? real.visitor : off, 2_000)
