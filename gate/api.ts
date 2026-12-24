import {accounts} from './account'
import {blobShelf} from './blob'
import {node} from './node'

/** /api/account на Vercel. Вход по коду стоит перед ним, как и перед страницами. */
export default node(accounts(blobShelf(), {limited: true}))
