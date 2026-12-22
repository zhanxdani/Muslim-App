/** Все надписи интерфейса. Религиозных текстов здесь нет: они лежат в content/ и проверяются имамом. */
export const t = {
  nav: {label: 'Главное меню', path: 'Путь', prayer: 'Намаз', times: 'Время', profile: 'Профиль'},
  skip: 'К содержанию',
  look: {title: 'Вид', playful: 'Лёгкий', calm: 'Спокойный'},
  home: {title: 'Ваш путь'},
  profile: {title: 'Профиль'},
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
