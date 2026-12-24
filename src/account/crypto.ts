import {plainName} from './rules'

/*
 * Пароль не покидает устройство. Из него и имени получаются два ключа: одним входят, другим шифруют прогресс.
 * По ключу входа нельзя узнать ключ шифрования, поэтому прочитать прогресс не может и тот, кто держит сервер.
 */
export type Keys = {id: string; auth: string; key: string}
const bytes = (s: string) => new Uint8Array(new TextEncoder().encode(s))
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
const to64 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s) }
const from64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const ROUNDS = 600_000

export async function keysOf(name: string, password: string): Promise<Keys> {
  const {subtle} = crypto, who = plainName(name)
  const hash = (s: string) => subtle.digest('SHA-256', bytes(s))
  const pass = await subtle.importKey('raw', bytes(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits'])
  const root = await subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: await hash(`put:salt:v1:${who}`), iterations: ROUNDS}, pass, 256)
  const base = await subtle.importKey('raw', root, 'HKDF', false, ['deriveBits'])
  const part = (info: string) => subtle.deriveBits({name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: bytes(info)}, base, 256)
  return {id: hex(await hash(`put:id:v1:${who}`)), auth: hex(await part('put:auth:v1')), key: to64(new Uint8Array(await part('put:box:v1')))}
}
const secret = (key: string, use: KeyUsage) => crypto.subtle.importKey('raw', from64(key), 'AES-GCM', false, [use])
export async function seal({id, key}: Keys, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const box = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: bytes(id)}, await secret(key, 'encrypt'), bytes(text)))
  const all = new Uint8Array(12 + box.length)
  all.set(iv); all.set(box, 12)
  return to64(all)
}
export async function unseal({id, key}: Keys, box: string): Promise<string> {
  const all = from64(box)
  return new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: all.slice(0, 12), additionalData: bytes(id)}, await secret(key, 'decrypt'), all.slice(12)))
}
