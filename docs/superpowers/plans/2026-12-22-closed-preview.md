# «Путь», этап 1а: закрытый показ. План реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** сайт для закрытого показа, где человек проходит ступени «Чистота» и «Намаз» (19 уроков), открывает намаз по шагам и видит время намаза.

**Architecture:** статический сайт без сервера. Религиозные тексты лежат в `content/` отдельно от программы, у каждого своя отметка имама с отпечатком содержания: изменился текст, отметка недействительна. Прогресс хранится только в браузере человека.

**Tech Stack:** Next.js 16 (static export), React 19, TypeScript, Zod 4, Vitest, Playwright 1.63.0 (точно эта версия: под неё стоит браузер), adhan 4, workbox-build 7, шрифты из @fontsource.

**Spec:** `docs/superpowers/specs/2026-12-21-islam-path-app-design.md`. Макеты: `docs/plan-page/index.html`.

Коран, энциклопедия, донаты и остальные три ступени входят в этап 1б, на него будет отдельный план.

## Global Constraints

- Язык интерфейса русский. Все надписи лежат в `src/i18n/ru.ts`, в компонентах строк нет.
- Мазхаб `hanafi` указан у каждого урока.
- Религиозный текст без действующей отметки имама не попадает в сборку `public`. В сборке `preview` на нём видна надпись «Имам ещё не проверил».
- Аят берётся только из источника (Tanzil или QuranEnc), не по памяти. Хадис только со сборником и номером.
- Нет учётных записей, сервера, рекламы, рейтингов, жизней и штрафов. Точные координаты никуда не отправляются.
- За пропуск намаза ничего не отнимается. Опыт за намаз выключен (`prayerXp: false`) до ответа имама.
- Тон «узнать об исламе». Призывов сменить веру нет.
- Пророков и сподвижников не изображаем, фигуры без черт лица, барс не совершает намаз.
- Работает на ширине 360 px, управляется с клавиатуры, контраст не ниже WCAG AA.

## Review Focus

1. **Телефон в другом часовом поясе.** Время считается по поясу города, а не телефона. (Задача 7)
2. **Вечер 31 декабря после иши.** Следующий фаджр берётся из таблицы нового года. (Задача 7)
3. **Город набран по-русски.** «Усть-Каменогорск» находит «Өскемен», «Костанай» находит «Қостанай». (Задача 7)
4. **Испорченный файл прогресса или запрет хранилища.** Приложение открывается, прежний прогресс не стирается. (Задача 3)
5. **Урок закрыли на середине или дважды нажали «Готово».** Возврат на ту же карточку, опыт начислен один раз. (Задачи 3 и 4)

## Файлы

```
content/books.json                      книги, утверждённые имамом
content/lessons/{purity,prayer}/NN-*.json
content/tests/{purity,prayer}.json      проверка ступени, 10 вопросов
content/prayers/{fajr,dhuhr,asr,maghrib,isha,witr}.json
content/assets.json                     рисунки и звук: файл, отпечаток, отметка
src/content/{schema,review,load}.ts     форма текстов, отметка, загрузка
src/progress/{store,streak}.ts          прогресс, опыт, серия дней
src/times/{muftyat,calc,next,cities}.ts время намаза
src/ui/                                 оболочка, два вида, карточки, рисунки
src/i18n/ru.ts  src/config.ts           надписи, настройки
src/app/                                страницы
scripts/{check-content,approve,fetch-cities,build-sw}.ts
tests/unit/  tests/e2e/
```

---

### Task 1: Каркас и отметка имама

**Files:** Create `package.json`, `next.config.ts`, `src/config.ts`, `src/content/{schema,review,load}.ts`, `scripts/{check-content,approve}.ts`, `content/books.json`, `content/assets.json`, `content/lessons/purity/02-four-obligations.json`; Test `tests/unit/{schema,review,load}.test.ts`

**Interfaces, Produces:**

```ts
type Source = {kind:'quran';sura:number;aya:string} | {kind:'hadith';collection:string;number:string} | {kind:'book';bookId:string;page:string}
type BySex = {male:string; female:string}
type Card = {id:string; title:string; body:string; why?:string; bySex?:BySex; assetId?:string; sources:Source[]}      // источников минимум 1
type Question = {id:string; prompt:string; options:string[]; answer:number; explain:string; sources:Source[]}          // 2–4 варианта
type Review = {by:string; date:string; hash:string} | null
type Stage = 'intro'|'faith'|'purity'|'prayer'|'life'
type Lesson = {id:string; stage:Stage; order:number; title:string; minutes:number; madhhab:'hanafi'; lang:'ru'; cards:Card[]; questions:Question[]; review:Review}  // 4–8 карточек, 3–5 вопросов, 3–5 минут
type StageTest = {id:string; stage:Stage; questions:Question[]; review:Review}   // ровно 10
type PoseId = 'takbir'|'qiyam'|'ruku'|'qawma'|'sujud'|'jalsa'|'qada'|'salam'
type PrayerId = 'fajr'|'dhuhr'|'asr'|'maghrib'|'isha'|'witr'
type PrayerStep = {id:string; title:string; pose:PoseId; arabic:string; translit:string; translation:string; repeat:number; note:string; bySex?:BySex; audioId?:string; sources:Source[]}
type PrayerGuide = {id:PrayerId; title:string; rakats:number; steps:PrayerStep[]; review:Review}
type Asset = {id:string; kind:'art'|'audio'; file:string; review:Review}
contentHash(item: object): string            // sha256 от JSON с отсортированными ключами, без поля review
isApproved(item): boolean                     // review есть и review.hash === contentHash(item)
type Mode = 'preview'|'public'                // из SITE_MODE, по умолчанию 'preview'
loadContent(mode: Mode): {lessons:(Lesson&{approved:boolean})[]; tests:…; guides:…; assets:…; skipped:string[]}
```

- [ ] **Шаг 1.** `git init` в новой папке `/home/user/put`, перенести туда `docs/`. Поставить зависимости. Если Next.js не принимает TypeScript 7, взять последнюю версию, которую он поддерживает.
- [ ] **Шаг 2. Тесты, которые сначала падают:**

```ts
expect(() => Lesson.parse({...ok, cards:[{...ok.cards[0], sources:[]}]})).toThrow()
expect(() => Lesson.parse({...ok, questions:[{...q, answer:9}]})).toThrow()             // ответ вне вариантов
expect(isApproved({...ok, review:null})).toBe(false)
const a = {...ok, review:{by:'Имам', date:'2027-01-10', hash:contentHash(ok)}}
expect(isApproved(a)).toBe(true)
expect(isApproved({...a, title:a.title+'.'})).toBe(false)                              // любая правка снимает отметку
expect(contentHash({b:1,a:2})).toBe(contentHash({a:2,b:1}))
expect(loadContent('public').lessons).toEqual([])                                       // черновик пропущен
expect(loadContent('public').skipped).toContain('purity-02')
expect(loadContent('preview').lessons[0].approved).toBe(false)
// урок с отметкой, но с рисунком без отметки, в public тоже пропускается
```

- [ ] **Шаг 3.** Написать `schema.ts`, `review.ts`, `load.ts`. Источник вида `book` со ссылкой на книгу, которой нет в `books.json`, это ошибка загрузки.
- [ ] **Шаг 4.** `npm run check-content` печатает таблицу «файл, проверен или нет» и завершается с ошибкой, если текст не проходит форму. `npm run approve -- <id> --by "<имя>" --date YYYY-MM-DD` ставит отметку. Команду запускает только человек после ответа имама.
- [ ] **Шаг 5.** Урок-образец `purity-02` «Четыре обязательных действия омовения» по тексту макета, источник Коран 5:6, `review: null`. Утверждение «не меньше четверти головы» требует источника из книги: до списка имама в уроке стоит книга `todo-imam` со статусом `awaiting`, такая книга допустима только в `preview`.
- [ ] **Шаг 6.** `npx vitest run`: всё проходит. Коммит `каркас, форма уроков и отметка имама`.

### Task 2: Оболочка и два вида

**Files:** Create `src/i18n/ru.ts`, `src/ui/{Shell,Nav,LookProvider}.tsx`, `src/ui/looks.css`, `src/app/{layout,page}.tsx`; Test `tests/e2e/shell.spec.ts`

**Interfaces, Produces:** `type Look = 'playful'|'calm'`; атрибут `data-look` на `<html>`; `useLook(): [Look, (l:Look)=>void]`; `<Shell active="path"|"prayer"|"times"|"profile">`; надписи `t.*` из `ru.ts`.

- [ ] **Шаг 1. Тест:** `/` показывает меню из четырёх пунктов «Путь, Намаз, Время, Профиль»; смена вида меняет `data-look` и сохраняется после перезагрузки; на ширине 360 px нет горизонтальной прокрутки; без JavaScript виден текст страницы.
- [ ] **Шаг 2.** Перенести цвета и шрифты обоих видов из макета в переменные `looks.css`. Вид ставится до первой отрисовки маленьким скриптом в `<head>`, чтобы экран не мигал.
- [ ] **Шаг 3.** Тест проходит. Коммит `оболочка и два вида`.

### Task 3: Прогресс на устройстве

**Files:** Create `src/progress/{store,streak}.ts`; Test `tests/unit/{store,streak}.test.ts`

**Interfaces, Produces:**

```ts
type Progress = {v:1; done:Record<string,string>; tests:Record<string,string>; at:Record<string,number>; xp:number; days:string[];
  prayers:Record<string,PrayerId[]>; look:Look; sex:'male'|'female'|null; start:'curious'|'new'|'refresh'|null; cityId:number|null; fix:Partial<Record<PrayerId|'sunrise',number>>; scale:1|1.15|1.3}
completeLesson(p:Progress, id:string, today:string): Progress      // +10 один раз
passTest(p:Progress, stage:Stage, right:number, today:string): Progress   // right>=8: +30 один раз
togglePrayer(p:Progress, date:string, id:PrayerId, prayerXp:boolean): Progress   // +2, только если prayerXp
streak(days:string[], today:string): number
level(done:number): 'curious'|'student'|'knows'                    // 0–6, 7–29, 30–38 уроков
exportProgress(p:Progress): string;  importProgress(s:string): Progress | null
useProgress(): [Progress, (f:(p:Progress)=>Progress)=>void]         // localStorage 'put.v1', при запрете память вкладки
```

- [ ] **Шаг 1. Тесты:**

```ts
expect(completeLesson(completeLesson(p0,'purity-02',d),'purity-02',d).xp).toBe(10)
expect(passTest(p0,'purity',7,d).tests).toEqual({});  expect(passTest(p0,'purity',8,d).xp).toBe(30)
expect(togglePrayer(p0,d,'fajr',false).xp).toBe(0)
expect(togglePrayer(togglePrayer(p0,d,'fajr',true),d,'fajr',true)).toEqual(p0)          // отметку можно снять
expect(streak(['2026-12-20','2026-12-21'],'2026-12-22')).toBe(2)                        // сегодня ещё не занимался
expect(streak(['2026-12-19','2026-12-21','2026-12-22'],'2026-12-22')).toBe(3)            // один пропуск за 7 дней прощён
expect(streak(['2026-12-17','2026-12-19','2026-12-21','2026-12-22'],'2026-12-22')).toBe(3) // второй пропуск обрывает
expect(importProgress('{сломано')).toBeNull();  expect(importProgress('{"v":1}')).toBeNull()
expect(importProgress(exportProgress(p1))).toEqual(p1)
// испорченная запись в localStorage: useProgress даёт пустой прогресс, а старая запись сохраняется под 'put.broken'
```

- [ ] **Шаг 2.** Написать обе части. Дата «сегодня» берётся по местному времени устройства, не через `toISOString`.
- [ ] **Шаг 3.** Тесты проходят. Коммит `прогресс, опыт и серия дней`.

### Task 4: Урок

**Files:** Create `src/ui/{LessonPlayer,QuestionCard,Sources,DraftBadge}.tsx`, `src/app/urok/[id]/page.tsx`; Test `tests/e2e/lesson.spec.ts`

**Interfaces:** Consumes `loadContent`, `completeLesson`, `useProgress`. Produces `<QuestionRun questions onFinish={(right:number)=>void} repeatWrong:boolean>`, `<Sources items>`, `<DraftBadge approved>`.

- [ ] **Шаг 1. Тест на `purity-02`:** видна надпись «Имам ещё не проверил»; карточки листаются кнопкой и стрелками; неверный ответ показывает объяснение, и тот же вопрос приходит в конце; после закрытия на третьей карточке возврат на третью; двойное нажатие «Готово» даёт 10 опыта, а не 20; в конце видны источники «Коран, 5:6», дата проверки (если есть) и «Сообщить об ошибке».
- [ ] **Шаг 2.** Сделать экран. «Сообщить об ошибке» открывает `config.feedbackUrl`; пока адреса нет, кнопка копирует номер урока и карточки. Текст `bySex` показывается по `progress.sex`, при `null` показываются оба варианта.
- [ ] **Шаг 3.** Тест проходит в обоих видах. Коммит `экран урока`.

### Task 5: Первый запуск, дорожка и проверка ступени

**Files:** Create `src/ui/{Path,Cub}.tsx`, `src/app/start/page.tsx`, `src/app/stupen/[stage]/proverka/page.tsx`; Modify `src/app/page.tsx`; Test `tests/e2e/path.spec.ts`

**Interfaces:** Consumes `QuestionRun`, `passTest`, `streak`, `level`. Produces `nextLesson(lessons:Lesson[], p:Progress): Lesson|null`.

- [ ] **Шаг 1. Тест:** три вопроса первого запуска можно пропустить; любой урок открыт сразу, замков нет; ступени «Знакомство», «Вера» и «Жизнь мусульманина» подписаны «Скоро»; 7 из 10 даёт «Попробуйте ещё раз» без потерь, 8 из 10 даёт «Ступень пройдена»; в лёгком виде видны барс и серия дней, в спокойном сверху время намаза (до задачи 7 место под него), а опыт только в профиле.
- [ ] **Шаг 2.** Сделать экраны по макету. `purity` и `prayer` стоят первыми рабочими ступенями.
- [ ] **Шаг 3.** Тест проходит. Коммит `дорожка и проверка ступени`.

### Task 6: Намаз по шагам

**Files:** Create `src/ui/{PrayerPlayer,Pose}.tsx`, `content/prayers/fajr.json`, `src/app/namaz/page.tsx`, `src/app/namaz/[id]/page.tsx`; Test `tests/e2e/prayer.spec.ts`

**Interfaces:** Consumes `PrayerGuide`, `BySex`. Produces `<Pose id:PoseId sex:'male'|'female'>`.

- [ ] **Шаг 1. Тест:** у шага видны поза, арабский текст с `lang="ar" dir="rtl"`, транскрипция, перевод и число повторов; касание правой половины экрана листает вперёд, левой назад; переключатель «мужчина / женщина» меняет рисунок и пояснение; экран не гаснет (Wake Lock, где он есть); без звукового файла кнопки звука нет.
- [ ] **Шаг 2.** Нарисовать 8 поз для мужчины и женщины, в профиль или анфас, без черт лица. Каждый рисунок занести в `assets.json` с `review: null`.
- [ ] **Шаг 3.** Черновик `fajr.json`: два ракаата целиком. Аяты аль-Фатихи подставить скриптом из QuranEnc, не вручную.
- [ ] **Шаг 4.** Тест проходит. Коммит `намаз по шагам`.

### Task 7: Время намаза

**Files:** Create `src/times/{muftyat,calc,next,cities}.ts`, `scripts/fetch-cities.ts`, `src/data/cities.kz.json`, `src/app/vremya/page.tsx`; Modify `src/app/page.tsx`; Test `tests/unit/times.test.ts`, `tests/e2e/times.spec.ts`

**Interfaces, Produces:**

```ts
type City = {id:number; title:string; region:string; lat:string; lng:string; tz:number}   // lat и lng строками, ровно как в службе
type DayTimes = {date:string; fajr:string; sunrise:string; dhuhr:string; asr:string; maghrib:string; isha:string}   // 'HH:MM' по поясу города
loadYear(city:City, year:number): Promise<DayTimes[]>     // https://api.muftyat.kz/prayer-times/{year}/{lat}/{lng}, хранится на устройстве
calcDay(lat:number, lng:number, tz:number, date:string, method:'dumk'|'mwl'|'makkah'): DayTimes   // adhan, Madhab.Hanafi
nextPrayer(days:DayTimes[], now:Date, tz:number): {id:PrayerId; at:string; date:string; inMinutes:number}
searchCity(q:string): City[]
```

- [ ] **Шаг 1. Тесты (Алматы 43.238293, 76.945465, пояс +5):**

```ts
const d21 = {date:'2026-12-21',fajr:'05:55',sunrise:'07:18',dhuhr:'11:53',asr:'14:41',maghrib:'16:23',isha:'17:46'}
expect(nextPrayer([d21], new Date('2026-12-21T08:29:00Z'), 5)).toMatchObject({id:'asr', inMinutes:72})   // 13:29 в Алматы, пояс телефона не важен
expect(nextPrayer([dec31, jan1], new Date('2026-12-31T18:00:00Z'), 5)).toMatchObject({id:'fajr', date:'2027-01-01'})
expect(searchCity('Усть-Каменогорск')[0].title).toContain('Өскемен')
expect(searchCity('костанай')[0].title).toContain('Қостанай')
// calcDay('dumk') для Алматы 21.12.2026: каждое время отличается от d21 не больше чем на 1 минуту
// calcDay('dumk') для Петропавла (54.862222, 69.140833) 20.06.2026: фаджр 02:05 ± 1, иша 22:45 ± 1
```

- [ ] **Шаг 2.** Метод `dumk`: `CalculationMethod.Other()`, углы фаджра и иши 15°, `Madhab.Hanafi`, `HighLatitudeRule.TwilightAngle`, поправки восход −3, зухр +3, аср +3, магриб +4 минуты. Сверено 22.12.2026 с расписанием ДУМК на весь 2026 год: фаджр и иша расходятся не больше чем на 1 минуту (Астана, Өскемен, Петропавл, Бурабай), остальные времена не больше чем на 3 минуты (Алматы, Астана, Ақтау, Өскемен, Петропавл, Шымкент). Правило для северных широт менять нельзя: с правилом по умолчанию летом на севере ошибка доходит до 114 минут.
- [ ] **Шаг 3.** Поиск города: `қ→к ғ→г ә→а ө→о ұ,ү→у і→и ң→н һ→х`, и таблица русских названий для областных центров и городов, где имя отличается (Өскемен, Орал, Петропавл, Семей, Екібастұз, Жезқазған и другие).
- [ ] **Шаг 4.** Экран «Время»: до намаза, дуга дня, шесть времён, поправка каждого в минутах. Внизу источник: «Расписание ДУМК» или «Расчёт, сверьтесь с мечетью». Служба недоступна и таблицы на устройстве нет: показать расчёт с этой пометкой. В декабре заранее загружать следующий год.
- [ ] **Шаг 5.** Тесты проходят. Коммит `время намаза`.

### Task 8: Профиль

**Files:** Create `src/app/profil/page.tsx`, `src/ui/{PrayerMarks,Transfer}.tsx`; Test `tests/e2e/profile.spec.ts`

- [ ] **Шаг 1. Тест:** видны уровень («Интересующийся», «Ученик», «Знающий основы»), опыт и серия; отметки пяти намазов за сегодня и вчера; при `prayerXp:false` опыт от отметки не меняется и надписи об опыте нет, при `true` рядом стоит «Это не савабы, а знак для вас»; прогресс сохраняется в файл и загружается в чистом браузере; чужой или битый файл даёт понятную ошибку, а прежний прогресс остаётся; размер текста меняется на трёх шагах; есть предупреждение об очистке браузера.
- [ ] **Шаг 2.** Сделать экран. Перед загрузкой файла спросить подтверждение: текущий прогресс заменится.
- [ ] **Шаг 3.** Тест проходит. Коммит `профиль и перенос прогресса`.

### Task 9: Без интернета, доступность, закрытость

**Files:** Create `scripts/build-sw.ts`, `public/manifest.webmanifest`, `src/app/robots.ts`; Test `tests/e2e/{offline,a11y,preview}.spec.ts`

- [ ] **Шаг 1. Тест:** после первого открытия без сети работают уроки, намаз по шагам и время сохранённого города; axe не находит серьёзных нарушений на всех страницах в обоих видах; сборка `preview` содержит `noindex` и `Disallow: /`; в файлах сборки `public` нет текста ни одного урока без отметки (поиск по `out/`); при новой версии появляется «Обновить», страница не перезагружается сама посреди урока.
- [ ] **Шаг 2.** `workbox-build` по папке `out/` после `next build`. Значок и имя приложения берутся из `config.ts`, чтобы сменить рабочее название в одном месте.
- [ ] **Шаг 3.** Тест проходит. Коммит `работа без интернета и закрытая сборка`.

### Task 10: Тексты: 19 уроков, 6 намазов, 2 проверки

**Ждёт заказчика:** список ханафитских книг и выбранный перевод Корана от имама. Без них задача не начинается.

- [ ] **Шаг 1.** Внести книги в `books.json`, убрать `todo-imam`.
- [ ] **Шаг 2.** «Чистота»: зачем чистота; четыре обязательных действия; омовение по шагам; сунны; что нарушает омовение; полное омовение; таяммум.
- [ ] **Шаг 3.** «Намаз»: зачем намаз; время; условия; кибла; аль-Фатиха; короткие суры; один ракаат; утренний намаз; намазы из трёх и четырёх ракаатов; витр; ошибки; пятничный намаз.
- [ ] **Шаг 4.** Зухр, аср, магриб, иша и витр по шагам. По 10 вопросов на ступень.
- [ ] **Шаг 5.** `npm run check-content` без ошибок формы. Отправлять имаму частями по 3–4 урока, замечания вносить, отметку ставить только после его «верно». Коммит на каждую часть.

### Task 11: Закрытый показ

**Ждёт заказчика:** учётная запись хостинга и адреса проверяющих.

- [ ] **Шаг 1.** Выложить сборку `preview` на Cloudflare Pages с входом по списку адресов почты (Cloudflare Access). Проверить, что без входа страница не открывается.
- [ ] **Шаг 2.** Листок для показа: что просим сделать, что записываем, что имам смотрит в омовении и утреннем намазе.
- [ ] **Шаг 3.** Показ пяти людям, которые не умеют совершать намаз. Участвуют только взрослые, с их согласия. Успех: у четырёх из пяти нет ошибок, которые делают омовение или намаз недействительными. Если нет, исправить уроки и повторить.
