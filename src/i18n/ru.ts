const forms = new Intl.PluralRules('ru')
/** Число со словом: 1 день, 2 дня, 5 дней. */
const count = (n: number, one: string, few: string, many: string) => `${n} ${{one, few, many, other: many, zero: many, two: few}[forms.select(n)]}`

/** Все надписи интерфейса. Религиозных текстов здесь нет: они лежат в content/ и проверяются имамом. */
export const t = {
  nav: {label: 'Главное меню', path: 'Путь', prayer: 'Намаз', times: 'Время', profile: 'Профиль'},
  skip: 'К содержанию',
  look: {title: 'Вид', playful: 'Лёгкий', calm: 'Спокойный'},
  update: {text: 'Есть новая версия', button: 'Обновить'},
  notFound: {title: 'Такой страницы нет', text: 'Возможно, адрес набран с ошибкой или урок ещё не готов.', home: 'На главную'},
  home: {
    none: 'Уроки готовятся', noneText: 'Каждый урок сначала проверяет имам. Первые появятся здесь.',
    title: 'Ваш путь', hello: 'Ассаляму алейкум!', helloCurious: 'Здравствуйте!', cub: 'Детёныш снежного барса',
    streak: (n: number) => `${count(n, 'день', 'дня', 'дней')} подряд`, xp: (n: number) => `${n} опыта`,
    begin: 'Начать урок', resume: 'Продолжить урок', allDone: 'Все готовые уроки пройдены', allDoneText: 'Их можно повторить в любой момент. Новые уроки появятся после проверки имамом.',
    minutes: (n: number) => `${n} мин`, passed: 'пройден', soon: 'Скоро', soonTitle: 'Остальные ступени', test: 'Проверить себя', testPassed: 'Ступень пройдена', lessonsDone: (n: number, of: number) => `${n} из ${of}`,
  },
  prayers: {fajr: 'Фаджр', sunrise: 'Восход', dhuhr: 'Зухр', asr: 'Аср', maghrib: 'Магриб', isha: 'Иша', witr: 'Витр'},
  prayer: {
    title: 'Намаз по шагам', text: 'Откройте перед намазом и листайте касанием.', close: 'Закрыть намаз', soon: 'Скоро', restart: 'Сначала',
    step: (n: number, of: number) => `Шаг ${n} из ${of}`, rakat: (n: number, of: number) => `Ракаат ${n} из ${of}`, rakats: (n: number) => count(n, 'ракаат', 'ракаата', 'ракаатов'),
    repeat: (n: number) => `Повторите ${count(n, 'раз', 'раза', 'раз')}`, pose: (title: string, sex: 'male' | 'female') => `${title}, ${sex === 'male' ? 'для мужчин' : 'для женщин'}`,
  },
  times: {
    title: 'Время намаза', left: (m: number) => (m < 60 ? `${m} мин` : m % 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${m / 60} ч`), until: (name: string) => `до намаза ${name}`,
    chip: (name: string, at: string, left: string) => `${name} в ${at}, через ${left}`, arc: (now: string, name: string, at: string) => `Дуга дня: сейчас ${now}, следующий ${name} в ${at}`,
    source: {official: 'Расписание ДУМК', fixed: 'Расписание ДУМК с вашей поправкой', mixed: 'Расписание ДУМК. Время на завтра рассчитано, сверьтесь с мечетью', loading: 'Расчёт. Уточняем по расписанию ДУМК…', calc: 'Расчёт, сверьтесь с мечетью'}, loading: 'Загружаем расписание…', choose: 'Выбрать город', change: 'Сменить город',
    fix: 'Поправить минуты', fixText: 'Если в вашей мечети время немного другое.', later: (name: string) => `${name}: на минуту позже`, earlier: (name: string) => `${name}: на минуту раньше`, minutes: (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)} мин`,
  },
  city: {title: 'Где вы живёте?', text: 'Нужно только для времени намаза. Город остаётся на вашем устройстве.', label: 'Город или село', none: 'Ничего не нашлось. Попробуйте название соседнего города.', hint: 'Пока есть города и сёла Казахстана.', often: 'Крупные города', failed: 'Не получилось загрузить список. Проверьте интернет и попробуйте ещё раз.'},
  quranCredit: (who: string, version: string) => `Аяты и перевод: QuranEnc.com, ${who}, версия ${version}`,
  stages: {intro: 'Знакомство', faith: 'Вера', purity: 'Чистота', prayer: 'Намаз', life: 'Жизнь мусульманина'},
  start: {
    skip: 'Пропустить', step: (n: number, of: number) => `Вопрос ${n} из ${of}`,
    who: {title: 'Что вам ближе?', text: 'Подскажем, с чего начать. Все уроки открыты в любом случае.', curious: 'Присматриваюсь к исламу', new: 'Недавно в исламе', refresh: 'Хочу укрепить основы'},
    look: {title: 'Какой вид вам нравится?', text: 'Уроки одинаковые. Вид можно сменить в профиле.', playful: 'Картинки, помощник и опыт на виду', calm: 'Время намаза и ничего лишнего'},
  },
  test: {
    title: (stage: string) => `Проверка: ${stage}`, close: 'Закрыть проверку', progress: (n: number, of: number) => `Вопрос ${n} из ${of}`, passed: 'Ступень пройдена', failed: 'Попробуйте ещё раз',
    score: (n: number) => `Верных ответов: ${n} из 10.`, need: 'Для отметки нужно 8. Вы ничего не потеряли, попыток сколько угодно.', again: 'Пройти ещё раз', finish: 'Готово',
  },
  profile: {title: 'Профиль', next: (name: string, n: number) => `До уровня «${name}» ещё ${count(n, 'урок', 'урока', 'уроков')}`},
  levels: {curious: 'Интересующийся', student: 'Ученик', knows: 'Знающий основы'},
  marks: {title: 'Мои намазы', text: 'Отметки видите только вы. За пропуск ничего не отнимается.', xp: 'Это не савабы, а знак для вас.', today: 'Сегодня', yesterday: 'Вчера'},
  size: {title: 'Размер текста', normal: 'Обычный', large: 'Крупный', huge: 'Очень крупный'},
  transfer: {
    title: 'Сохранить прогресс', text: 'Прогресс хранится только в этом браузере. Если вы очистите данные браузера, он пропадёт. На iPhone Safari может удалить его и сам, если не заходить на сайт неделю. Сохраните его в файл: с ним можно перейти и на другое устройство.',
    save: 'Сохранить в файл', load: 'Загрузить из файла', ask: (n: number, xp: number) => `В файле ${count(n, 'урок', 'урока', 'уроков')}, ${xp} опыта. Прогресс на этом устройстве заменится.`, yes: 'Заменить', no: 'Отмена',
    done: 'Прогресс загружен', bad: 'Это не файл прогресса или он повреждён. Ваш прогресс не изменился.',
  },
  next: 'Дальше',
  back: 'Назад',
  draft: 'Имам ещё не проверил',
  checked: (by: string, date: string) => `Проверил ${by}, ${new Intl.DateTimeFormat('ru', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(date))}`,
  sex: {title: 'Показывать', male: 'Для мужчин', female: 'Для женщин'},
  lesson: {
    close: 'Закрыть урок', progress: (n: number, of: number) => `Шаг ${n} из ${of}`, why: 'Почему так?', done: 'Урок пройден', xp: (n: number) => `+${n} опыта`, finish: 'Готово',
  },
  question: {right: 'Верно.', wrong: 'Не совсем.', again: 'Этот вопрос ещё вернётся.'},
  sources: {title: 'Источники', quran: 'Коран', number: '№', page: 'с.'},
  report: {button: 'Сообщить об ошибке', copied: 'Номер скопирован. Пришлите его нам вместе с замечанием.', failed: (id: string) => `Пришлите нам этот номер: ${id}`},
}
