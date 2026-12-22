/** Собирает лист проверки для имама из папки content/: docs/imam-sheet/index.html. Запуск: npm run imam-sheet */
import {readFileSync, writeFileSync} from 'node:fs'
import {loadContent} from '../src/content/load'
import type {Card, PrayerStep, Question, Source} from '../src/content/schema'
import {STAGES} from '../src/content/stages'
import {t} from '../src/i18n/ru'
import {sourceText} from '../src/ui/Sources'

const ASK: [string, string][] = [
  ['Книги', 'Уроки о чистоте и намазе написаны по трём книгам: «Нур аль-идах» и «Мараки аль-фалях» аш-Шурунбулали, «Мухтасар» аль-Кудури. Годятся ли они, или назовёте другие?'],
  ['Книги о вере', 'Уроки «Знакомство» и «Вера» опираются на «Аль-Фикх аль-акбар», который приписывают Абу Ханифе, и на «Акыду» ат-Тахави. Взят только их текст, без примечаний издателей. Подходят ли эти книги и издания?'],
  ['Как принимают ислам', 'Написано: человек понял шахаду, поверил и сам её произнёс, с этого момента он мусульманин. Сказать её можно и дома, а в мечети помогут. Верно ли это? Нужны ли свидетели, что сказать о купании, об отказе от прежней веры, о долгах и чужих вещах?'],
  ['Подростку', 'Уроки может читать школьник из немусульманской семьи. Добавить ли совет поговорить с родителями, и если да, то какими словами?'],
  ['Шахада в уроке', 'Человек может прочитать шахаду вслух, пока учится. В уроке сказано, что это ещё не значит принять ислам: дела судят по намерению. Согласны ли вы с этим?'],
  ['Предопределение', 'Для новичка написано: всё создаёт Аллах, и наши поступки тоже, но выбор делает сам человек. Достаточно ли это точно и понятно?'],
  ['Прежние Писания', 'Написано: люди со временем изменили прежние Писания, а рассказы из них без подтверждения в Коране не называют ни правдой, ни ложью. Ещё сказано, что по-русски Забур называют Псалтирью, а Инджиль Евангелием. Подходят ли эти слова?'],
  ['Иса и распятие', 'В уроке «Пророки» сказано, что Иса (мир ему) не Бог и не сын Бога, что его не распяли, Аллах вознёс его к Себе и он вернётся. Христиане названы без спора. Верен ли тон?'],
  ['О чём уроки молчат', 'Мы не пишем о заступничестве, об обращении к Аллаху через праведников и об участи тех, до кого не дошёл призыв: это темы для разговора с учителем. Согласны ли вы, или о чём-то нужно сказать?'],
  ['Закят и хадж кратко', 'О закяте сказано: взрослый мусульманин, мера сверх долгов и нужного, раз в год, с денег сороковая часть. О хадже: здоровье, деньги на дорогу и на семью. Условия о разуме, безопасном пути и спутнике для женщины отложены до отдельных уроков. Годится ли так?'],
  ['Омовение для Корана', 'Написано, что Коран берут в руки с омовением. Как сказать о чтении с телефона и о книге, где один перевод?'],
  ['«Мир ему» коротко', 'После имени Пророка мы пишем «(мир ему)», а полные слова «мир ему и благословение Аллаха» даём при первом упоминании. Можно ли так, или писать полностью каждый раз?'],
  ['Рисунки к урокам о вере', 'Нарисованы Кааба, гора Хира, Коран на подставке и образы: светильники, росток, лодка. Аллаха, пророков, ангелов, рая и ада на рисунках нет. Всё ли здесь уместно?'],
  ['Перевод Корана', 'Сейчас стоит перевод Абу Аделя с сайта QuranEnc. Оставить его или взять другой, например «Калям Шариф» от ДУМ Республики Татарстан?'],
  ['Сноска к суре «аль-Каусар»', 'Переводчик пишет, что сура ниспослана после смерти Ибрахима, сына Пророка (мир ему). Но суру обычно считают мекканской, а в хадисе Муслима № 400 назван другой случай. Показывать ли эту сноску?'],
  ['Перевод «ас-Самад»', 'В переводе Абу Аделя стоит «Аллах — Един (Своей сущностью)». Подходит ли это, или нужно пояснение?'],
  ['Текст кунута', 'Взят полный текст из «Нур аль-идах», с. 77. На azan.kz он короче. Какой учить новичку?'],
  ['Женщина и чтение вслух', 'Написано: если женщина молится одна, она читает тихо и там, где мужчина может читать вслух. Верно ли это?'],
  ['Поклоны женщины', 'В поясном поклоне пальцы вместе, в земном руки прижаты к бокам и живот касается бёдер. Нужно ли добавить что-то ещё, например про локти на полу?'],
  ['Витр в одиночку', 'Написано «читайте тихо». «Нур аль-идах», с. 55 даёт выбор тому, кто один молится добровольный намаз ночью. Относится ли это к витру?'],
  ['Указательный палец', 'В ташаххуде: поднять на «ляя иляяха», опустить на «илляллаах». Так и оставить?'],
  ['Конец зухра', 'Написано по Абу Ханифе: тень вдвое длиннее предмета. Мнение Абу Юсуфа и Мухаммада указано рядом. Достаточно ли этого?'],
  ['Конец магриба', 'Написано по Абу Юсуфу и Мухаммаду: пока не погаснет красная заря. Мнение Абу Ханифы о белом свете указано рядом. Верно ли выбрано?'],
  ['Сунна омовения', 'Намерение, порядок и протирание всей головы в «Нур аль-идах» названы сунной, у аль-Кудури желательным. В уроке: «сунна», а про порядок названы оба мнения. Подходит?'],
  ['Сон сидя с опорой', '«Нур аль-идах» пишет, что такой сон омовения не нарушает, аль-Кудури пишет, что нарушает. В уроке названы оба мнения и совет сделать омовение заново.'],
  ['Другие мазхабы', 'В трёх местах сказано, что в других мазхабах иначе: кровь из ранки, чтение за имамом, витр. Оставить эти пояснения или убрать, чтобы не путать новичка?'],
  ['Купание в пятницу', 'Хадис говорит о нём строго, учёные мазхаба считают его сунной. Так и написано. Верно?'],
  ['Рисунки людей', 'Лица нарисованы без черт. Подходят ли такие рисунки? Все они ниже на этой странице.'],
  ['Помощник приложения', 'Можно ли показывать детёныша снежного барса? Он не совершает намаз и не говорит о религии. На открытом сайте его пока нет.'],
  ['Пейзаж и дорожка уроков', 'Сайт украшен горами, мечетью и небом, которое меняется к каждому намазу. Уроки стоят вдоль четырёх дорог: степной, горной, речной и ковровой с узором. Внизу экрана есть полоса с узором молитвенных арок. Уместно ли это? Снимок ниже, в разделе «Рисунки».'],
  ['Названия уровней', '«Интересующийся», «Ученик», «Знающий основы». Подходят?'],
  ['Очки за намаз', 'За уроки человек получает очки. За отметку «я прочитал намаз» очков сейчас нет. Можно ли их давать, или это вредит искренности?'],
]

const {lessons, guides: prayers, tests: stageTests, books, assets, art} = loadContent('preview')
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const ar = (s: string) => `<p class="ar" lang="ar" dir="rtl">${esc(s)}</p>`
const p = (label: string, s?: string) => (s ? `<p>${label && `<b>${label}</b> `}${esc(s)}</p>` : '')
const sex = (x?: {male: string; female: string}) => (x ? p('Мужчинам:', x.male) + p('Женщинам:', x.female) : '')
const proof = (list: Source[]) => `<ul>${list.map(s => `<li>${esc(sourceText(s, books))}${'quote' in s && s.quote ? ar(s.quote) : ''}</li>`).join('')}</ul>`
const row = (n: string, title: string, body: string, sources: Source[]) => `<article><div><h3>${n}. ${esc(title)}</h3>${body}</div>${proof(sources)}</article>`
const card = (c: Card, i: number) => row(`Карточка ${i + 1}`, c.title, p('', c.body) + (c.ayah ? ar(c.ayah.arabic) + p('', c.ayah.translation) : '') + sex(c.bySex) + p('Почему так?', c.why), c.sources)
const question = (q: Question, i: number) => row(`Вопрос ${i + 1}`, q.prompt, `<ol>${q.options.map((o, k) => `<li${k === q.answer ? ' class="ok"' : ''}>${esc(o)}${k === q.answer ? ' (верный ответ)' : ''}</li>`).join('')}</ol>${p('Пояснение:', q.explain)}`, q.sources)

// одинаковые шаги разных намазов показаны полностью один раз
const shown = new Map<string, string>()
const step = (name: string) => (s: PrayerStep, i: number) => {
  const {id, rakat, ...same} = s, key = JSON.stringify(same), first = shown.get(key), n = `Шаг ${i + 1}`
  if (first) return `<p class="same">${n}. ${esc(s.title)}, ракаат ${rakat}: то же, что «${esc(first)}».</p>`
  shown.set(key, `${name}, шаг ${i + 1}`)
  return row(n, `${s.title}, ракаат ${rakat}${s.repeat > 1 ? `, ${s.repeat} раза` : ''}`, ar(s.arabic) + p('Произношение:', s.translit) + p('Перевод:', s.translation) + p('Что делать:', s.note) + sex(s.bySex), s.sources)
}
const parts: {id: string; title: string; html: string}[] = [
  ...STAGES.flatMap(stage => [
    ...lessons.filter(l => l.stage === stage).map(l => ({id: l.id, title: `${t.stages[stage]} ${l.order}. ${l.title}`, html: l.cards.map(card).join('') + l.questions.map(question).join('')})),
    ...stageTests.filter(x => x.stage === stage).map(x => ({id: x.id, title: `Проверка ступени «${t.stages[stage]}»`, html: x.questions.map(question).join('')})),
  ]),
  ...prayers.map(g => ({id: `namaz-${g.id}`, title: `${g.title} по шагам`, html: g.steps.map(step(g.title)).join('')})),
]
const pictures = assets.filter(a => a.kind === 'art')
const shows = (id: string) => {
  const pose = id.match(/^pose-(.+)-(male|female)$/)
  if (pose) return `${prayers.flatMap(g => g.steps).find(s => s.pose === pose[1])?.title ?? pose[1]}, ${pose[2] === 'male' ? 'мужчина' : 'женщина'}`
  return lessons.flatMap(l => l.cards).find(c => c.assetId === id)?.title ?? 'Помощник приложения'
}
const row1 = ['takbir', 'qiyam', 'ruku', 'qawma', 'sujud', 'qada'].map(x => art[`pose-${x}-male`]).filter(Boolean)

writeFileSync('docs/imam-sheet/index.html', `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Лист проверки для имама</title>
<meta name="claude:search" content="Все религиозные тексты приложения «Путь» на одной странице: уроки об исламе, вере, чистоте и намазе, шесть намазов по шагам, вопросы и рисунки. Рядом с каждым текстом книга, страница и цитата на арабском. Сверху вопросы, на которые нужен ответ имама.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@800&family=Onest:wght@400;700&family=Scheherazade+New:wght@500&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#0a1b21);--ink:light-dark(#0d2a33,#e4f1f1);--tile:light-dark(#0b7a84,#0a4f58);--pale:light-dark(#dff3f2,#102d35);--line:light-dark(#bfdcdc,#24474f);--ok:light-dark(#0b6b3a,#7fdca6)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Onest,system-ui,sans-serif;overflow-x:clip}
header,section,footer{padding:clamp(24px,4vw,48px) max(5vw,16px)}
header{background:var(--tile);color:#fff}header>p,section>p{max-width:70ch}
h1,h2,h3{font-family:Nunito,system-ui,sans-serif;font-weight:800;line-height:1.15;margin:0 0 12px;text-wrap:balance}
h1{font-size:clamp(32px,5vw,48px)}h2{font-size:clamp(24px,3vw,32px)}h3{font-size:18px}p{margin:0 0 8px}
a{color:inherit;overflow-wrap:anywhere}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin-top:24px}.row svg{width:100%;display:block}
.ask{padding:0;margin:0;list-style:none;counter-reset:n;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:20px 32px}
.ask li{counter-increment:n}.ask h3::before{content:counter(n) ". "}
.toc{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:0 32px}.toc a{padding:11px 0;border-bottom:1px solid var(--line)}
.pics{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px}.pics figure{margin:0}.vid{display:block;width:100%;max-width:560px;border-radius:12px;margin:0 0 16px}.pics svg{width:100%;height:auto;display:block;background:#d4f1f2;border-radius:12px}figcaption{font-size:14px;margin-top:4px}
.pale{background:var(--pale)}
article{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:8px 40px;padding:20px 0;border-top:1px solid var(--line)}
article ul{margin:0;padding:0;list-style:none;font-size:14px}article ul li{margin-bottom:10px}article ol{margin:0 0 8px;padding-left:22px}
.ok{color:var(--ok);font-weight:700}.same{border-top:1px solid var(--line);padding:10px 0;margin:0}
.ar{font:500 24px/1.9 "Scheherazade New",serif;white-space:pre-line;margin:0 0 6px}ul .ar{font-size:20px;line-height:1.8;margin:2px 0 0}article p{white-space:pre-line}
@media(max-width:760px){article{grid-template-columns:minmax(0,1fr)}}
@media print{article{break-inside:avoid}header{color:#000}}
</style></head><body>
<header><h1>Лист проверки для имама</h1>
<p>Здесь все религиозные тексты приложения «Путь» для новичков: ${lessons.length} уроков, ${stageTests.length} проверки, ${prayers.length} намазов по шагам и ${pictures.length} рисунков. Мазхаб ханафитский. Пока имам не подтвердил текст, на открытом сайте его нет.</p>
<p>Просьба к имаму: ответить на ${ASK.length} вопросов и отметить ошибки. Удобно называть место, например «Намаз 5, карточка 3». Рядом с каждым текстом стоят книга, страница и слова из неё.</p>
<div class="row">${row1.join('')}</div></header>
<section><h2>Вопросы, где нужно ваше решение</h2><ol class="ask">${ASK.map(([h, s]) => `<li><h3>${esc(h)}</h3><p>${esc(s)}</p></li>`).join('')}</ol></section>
<section class="pale"><h2>Откуда взяты тексты</h2>
${books.map(b => `<p>${esc(b.title)}: ${b.url ? `<a href="${esc(b.url)}">${esc(b.url)}</a>` : ''}</p>`).join('')}
<p>Аяты и перевод: <a href="https://quranenc.com/ru/browse/russian_aboadel">QuranEnc, перевод Абу Аделя</a>. Хадисы указаны по номерам сборников. Страницы даны по электронным изданиям, с бумажными книгами они не сверялись.</p>
<p>Хадис ат-Тирмизи № 3334 (урок «${esc(lessons.find(l => l.id === 'purity-01')!.title)}») Ахмад Шакир и аль-Албани назвали хорошим, Зубайр Али Заи слабым.</p></section>
<section><h2>Содержание</h2><nav class="toc">${parts.map(x => `<a href="#${x.id}">${esc(x.title)}</a>`).join('')}<a href="#pictures">Рисунки</a></nav></section>
${parts.map((x, i) => `<section id="${x.id}"${i % 2 ? '' : ' class="pale"'}><h2>${esc(x.title)}</h2>${x.html}</section>`).join('\n')}
<section id="pictures"><h2>Рисунки</h2><img class="vid" alt="Главная страница: горы, мечеть и четыре дороги с уроками, степная, горная, речная и ковровая" src="data:image/jpeg;base64,${readFileSync('docs/imam-sheet/glavnaya.jpg', 'base64')}"><div class="pics">${pictures.map(a => `<figure>${art[a.id]}<figcaption>${esc(shows(a.id))}</figcaption></figure>`).join('')}</div></section>
</body></html>
`)
console.log(`Лист собран: ${parts.length} разделов, вопросов ${ASK.length}, рисунков ${pictures.length}`)
