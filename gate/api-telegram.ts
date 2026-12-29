import {node} from './node'
import {off, real} from './telegram'

/** /api/telegram на Vercel: сюда Telegram присылает нажатия владельца. */
export default node(real.ready ? real.hook : off, 60_000)
