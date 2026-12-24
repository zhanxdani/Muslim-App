import {BlobPreconditionFailedError, del, get, put} from '@vercel/blob'
import type {Shelf} from './shelf'

/** Полка в закрытом хранилище Vercel Blob. Хватает для показа; перед открытым запуском нужна настоящая база: здесь около двух тысяч записей в месяц. */
export function blobShelf(folder = 'accounts'): Shelf {
  const path = (id: string) => `${folder}/${id}.json`
  const how = {access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60} as const
  const unlessChanged = async (f: () => Promise<unknown>) => { try { await f(); return true } catch (e) { if (e instanceof BlobPreconditionFailedError) return false; throw e } }
  const shelf: Shelf = {
    async get(id) {
      const r = await get(path(id), {access: 'private', useCache: false})
      return r?.statusCode === 200 ? {text: await new Response(r.stream).text(), tag: r.blob.etag} : null
    },
    async add(id, text) {
      // отдельной ошибки «уже есть» у хранилища нет, поэтому после отказа смотрим сами
      try { await put(path(id), text, {...how, allowOverwrite: false}); return true } catch (e) { if (await shelf.get(id)) return false; throw e }
    },
    swap: (id, text, tag) => unlessChanged(() => put(path(id), text, {...how, allowOverwrite: true, ifMatch: tag})),
    drop: (id, tag) => unlessChanged(() => del(path(id), {ifMatch: tag})),
  }
  return shelf
}
