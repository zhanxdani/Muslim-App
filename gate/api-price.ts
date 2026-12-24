import {node} from './node'
import {prices} from './price'

/** /api/price на Vercel. */
export default node(prices())
