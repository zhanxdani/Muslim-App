// После next build: npx tsx scripts/build-sw.ts <папка>. Готовит запас, с которым сайт работает без интернета, и sw.js.
import {zapas} from './zapas'
const dir = process.argv[2] ?? 'out', {build, packs, files} = zapas(dir)
console.log(`Запас для работы без сети: сборка ${build}, ${packs} пачек страниц и ${files} файлов программы`)
