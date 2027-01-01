/*
 * Собирает src/data/cities.world.json: города Европы от 30 000 жителей, Узбекистана, Таджикистана и Туркменистана от 15 000, остального мира от 200 000 и все столицы.
 * Данные: GeoNames (geonames.org), лицензия CC BY 4.0. Запуск: npx tsx scripts/world-cities.ts <cities15000.json> <countries.json> <kinds.json> <russia-cities.json>.
 * Первые два файла из пакета geonamescache. kinds: вид места по номеру GeoNames ({"2950159": "PPLC"}), вынут из пакета all-the-cities: по нему отсеиваем районы городов (PPLX). Последний файл из пакета russia-cities-data.
 * Русское имя берётся из других названий города. Помет о языке там нет, поэтому у столиц и крупных городов имя проверено глазами и вписано в NAMES, города России названы по списку городов России, у остальных выбирает счёт score.
 * Имени кириллицей нет: город показан латиницей.
 */
import {readFileSync, writeFileSync} from 'node:fs'

type Raw = {geonameid: number; name: string; latitude: number; longitude: number; countrycode: string; population: number; timezone: string; alternatenames: string[]}
const [citiesPath, countriesPath, kindsPath, russiaPath] = process.argv.slice(2)
const raw = Object.values(JSON.parse(readFileSync(citiesPath!, 'utf8')) as Record<string, Raw>), lands = JSON.parse(readFileSync(countriesPath!, 'utf8')) as Record<string, {capital: string}>
const kinds = JSON.parse(readFileSync(kindsPath!, 'utf8')) as Record<string, string>, russia = JSON.parse(readFileSync(russiaPath!, 'utf8')) as {name: string; coords: {lat: number; lon: number}}[]

const EUROPE = new Set('AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH TR UA GB VA GE AM AZ FO GI GG JE IM AX SJ'.split(' '))
const NEAR = new Set(['UZ', 'TJ', 'TM']), OWN = new Set(['KG', 'KZ'])
/** Районы больших городов и двойники: в списке городов им не место. */
const SKIP = new Set([3046446, 3054667, 12747063, 7303419, 1512296, 1514230, 1514257, 99071, 388349, 101760])
/** Первое имя показываем, по остальным тоже находим. */
const NAMES: Record<number, string> = {
  3169070: 'Рим|Roma', 2988507: 'Париж', 2761369: 'Вена|Wien', 2673730: 'Стокгольм', 756135: 'Варшава|Warszawa', 2618425: 'Копенгаген|København', 3173435: 'Милан|Milano', 3165524: 'Турин|Torino', 3164603: 'Венеция|Venezia|Местре', 2861650: 'Нюрнберг|Nürnberg', 2911298: 'Гамбург', 792680: 'Белград|Beograd', 683506: 'Бухарест|București', 2510911: 'Севилья|Seville', 2800866: 'Брюссель|Bruxelles', 2993458: 'Монако|Монте-Карло', 3067696: 'Прага|Praha', 2655603: 'Бирмингем', 727011: 'София', 3172394: 'Неаполь|Napoli', 2509954: 'Валенсия', 264371: 'Афины|Athina', 2925533: 'Франкфурт-на-Майне|Франкфурт', 618426: 'Кишинёв',
  2711537: 'Гётеборг', 2928810: 'Эссен', 3176219: 'Генуя|Genova', 593116: 'Вильнюс', 2267057: 'Лиссабон|Lisboa', 2650225: 'Эдинбург', 2934691: 'Дуйсбург', 2747373: 'Гаага|Den Haag', 3099434: 'Гданьск', 785842: 'Скопье', 3183875: 'Тирана', 3083829: 'Щецин', 588409: 'Таллин|Таллинн',
  2515270: 'Лас-Пальмас-де-Гран-Канария|Лас-Пальмас', 675810: 'Яссы', 3176959: 'Флоренция|Firenze', 2654993: 'Брэдфорд', 627904: 'Гродно', 625665: 'Могилёв', 3102014: 'Быдгощ', 2652221: 'Ковентри', 2990440: 'Ницца', 765876: 'Люблин', 2949186: 'Билефельд', 2655613: 'Беркенхед',
  660158: 'Эспоо', 680963: 'Констанца', 2954172: 'Аугсбург', 2636432: 'Суонси', 2641673: 'Ньюкасл-апон-Тайн|Ньюкасл', 776069: 'Белосток', 3096472: 'Катовице', 2892794: 'Карлсруэ', 2633691: 'Вулвергемптон', 3099424: 'Гдыня', 3104499: 'Витория', 3247449: 'Ахен', 2735943: 'Порту|Порто',
  665087: 'Тимишоара', 3119841: 'Ла-Корунья', 2992166: 'Монпелье', 2755251: 'Гронинген', 3193044: 'Подгорица', 2756253: 'Эйндховен', 2518559: 'Эльче', 680332: 'Крайова', 146268: 'Никосия', 2960316: 'Люксембург', 2911522: 'Галле', 3041563: 'Андорра-ла-Велья|Андорра', 3168070: 'Сан-Марино',
  3413829: 'Рейкьявик', 2660646: 'Женева|Genève', 2661604: 'Базель|Basel', 2657896: 'Цюрих', 2661552: 'Берн', 2886242: 'Кёльн|Köln|Cologne', 2867714: 'Мюнхен|München', 3191281: 'Сараево', 658225: 'Хельсинки', 2692969: 'Мальмё', 3195506: 'Марибор', 6691831: 'Ватикан', 2562305: 'Валлетта|Мальта',
  524901: 'Москва', 498817: 'Санкт-Петербург|Питер|Ленинград', 1496153: 'Омск', 501175: 'Ростов-на-Дону|Ростов', 479123: 'Ульяновск', 2022890: 'Хабаровск', 1489425: 'Томск', 1496990: 'Новокузнецк', 535121: 'Липецк', 538560: 'Курск', 571476: 'Брянск', 581049: 'Архангельск', 491687: 'Смоленск', 498698: 'Саранск', 569223: 'Череповец', 558418: 'Грозный', 524305: 'Мурманск', 515012: 'Орёл', 511565: 'Пенза',
  745044: 'Стамбул|Истанбул', 703448: 'Киев', 698740: 'Одесса', 709930: 'Днепр|Днепропетровск', 315202: 'Эскишехир', 709717: 'Донецк', 315368: 'Эрзурум', 702550: 'Львов', 703845: 'Кривой Рог', 316541: 'Диярбакыр', 315808: 'Элязыг', 702658: 'Луганск', 310859: 'Кахраманмараш', 586523: 'Гянджа|Гянжа', 687700: 'Запорожье', 323777: 'Анталья|Анталия',
  1514588: 'Андижан', 1219649: 'Туркменабат|Чарджоу', 1514891: 'Канибадам', 601734: 'Дашогуз', 1514879: 'Худжанд|Ходжент', 1215957: 'Термез', 1513886: 'Джизак', 1514382: 'Бешарык', 1514402: 'Бекабад', 601594: 'Туркменбашы|Красноводск', 1513966: 'Гулистан', 1217474: 'Денау', 1219762: 'Байрамали', 1217007: 'Касан', 1514387: 'Беруни', 1512473: 'Ургенч', 1513064: 'Алмалык', 1512979: 'Коканд|Кукон', 162183: 'Ашхабад|Ашгабат', 1513331: 'Кувасай', 601323: 'Кунград', 1512832: 'Шахрихан', 1217662: 'Бухара',
  1816670: 'Пекин', 1795565: 'Шэньчжэнь', 1809858: 'Гуанчжоу', 1566083: 'Хошимин|Сайгон', 1815286: 'Чэнду', 3448439: 'Сан-Паулу', 3530597: 'Мехико', 1185241: 'Дакка', 360630: 'Каир', 1812545: 'Дунгуань', 993800: 'Йоханнесбург', 1799962: 'Нанкин', 1808926: 'Ханчжоу', 5128581: 'Нью-Йорк', 1642911: 'Джакарта', 1277333: 'Бангалор', 1581130: 'Ханой', 1668341: 'Тайбэй', 1814906: 'Чунцин', 1819729: 'Гонконг', 112931: 'Тегеран', 2034937: 'Шэньян', 3451190: 'Рио-де-Жанейро', 1886760: 'Сучжоу', 1279233: 'Ахмадабад', 160263: 'Дар-эс-Салам', 361058: 'Александрия', 1609350: 'Бангкок', 1808722: 'Хэфэй',
  105343: 'Джидда|Жидда', 1264527: 'Ченнаи', 1275004: 'Калькутта', 1790645: 'Сямынь', 1790923: 'Уси', 1805753: 'Цзинань', 1793511: 'Тайюань', 108410: 'Эр-Рияд|Рияд', 12908892: 'Новый Тайбэй', 1795270: 'Шицзячжуан', 1205733: 'Читтагонг', 1804651: 'Куньмин', 5368361: 'Лос-Анджелес', 1179400: 'Фейсалабад', 292223: 'Дубай', 1848354: 'Йокогама', 1810821: 'Фучжоу', 1799397: 'Нинбо', 1793346: 'Таншань', 1838524: 'Пусан', 1815577: 'Чанша', 1692192: 'Кесон-Сити', 1269515: 'Джайпур', 1809461: 'Гуйян', 1625822: 'Сурабая', 1804430: 'Ланьчжоу', 1806776: 'Хуэйчжоу', 3435910: 'Буэнос-Айрес', 1668399: 'Тайчжун', 1816971: 'Баодин', 1673820: 'Гаосюн', 3470127: 'Белу-Оризонти', 2352778: 'Абуджа',
  1791388: 'Вэньчжоу', 1177662: 'Гуджранвала', 1264733: 'Лакхнау', 1835329: 'Тэгу', 2036892: 'Хух-Хото', 1799722: 'Наньтун', 1787093: 'Яньтай', 1795855: 'Шаосин', 3469058: 'Бразилиа', 1790437: 'Чжухай', 3492908: 'Санто-Доминго', 2324774: 'Порт-Харкорт', 964137: 'Претория', 170063: 'Алеппо|Халеб', 1791681: 'Вэйфан', 3911925: 'Ла-Пас', 2128295: 'Саппоро', 292968: 'Абу-Даби', 1821306: 'Пномпень', 170654: 'Дамаск', 1735161: 'Куала-Лумпур', 104515: 'Мекка', 109223: 'Медина', 1040652: 'Мапуту', 3718426: 'Порт-о-Пренс', 281184: 'Иерусалим|Аль-Кудс|Кудс',
  292913: 'Эль-Айн', 1651944: 'Вьентьян', 107968: 'Эт-Таиф|Таиф', 3583361: 'Сан-Сальвадор', 109353: 'Эль-Хардж', 4568127: 'Сан-Хуан', 105072: 'Хамис-Мушайт', 291074: 'Рас-эль-Хайма', 290030: 'Доха', 1261481: 'Нью-Дели', 109571: 'Эль-Хуфуф', 2088122: 'Порт-Морсби', 289888: 'Эр-Райян', 3378644: 'Джорджтаун', 3571824: 'Нассау', 110690: 'Абха', 934154: 'Порт-Луи', 3573890: 'Порт-оф-Спейн', 4035413: 'Апиа', 3580661: 'Джорджтаун', 3577430: 'Род-Таун', 426272: 'Гитега', 4795467: 'Шарлотта-Амалия', 3573197: 'Гамильтон', 2158177: 'Мельбурн', 2147714: 'Сидней', 285787: 'Эль-Кувейт|Кувейт', 1526384: 'Алматы',
}
/** То же для городов поменьше: страна, имя в GeoNames, русское имя. Минус вместо имени: это район, его не берём. */
const MORE = `
GB: Islington=-; City of Westminster=-; Bexley=-; Barking=-; Archway=-; Croydon=-; Ilford=-; Enfield Town=-; Harrow=-; Saint Peters=-; Walthamstow=-; Dagenham=-; Romford=-; Hayes=-; Wembley=-; Mansfield=Мансфилд; Wakefield=Уэйкфилд; Newcastle under Lyme=Ньюкасл-андер-Лайм; West Bromwich=Уэст-Бромидж; Hemel Hempstead=Хемел-Хемпстед; Harlow=Харлоу; Watford=Уотфорд; Worthing=Уэртинг; Swindon=Суиндон; Blackburn=Блэкберн; Blackpool=Блэкпул; Wigan=Уиган; High Peak=Хай-Пик; Basingstoke=Бейзингсток; Southampton=Саутгемптон
TR: Esenyurt=-; Çankaya=-; Bağcılar=-; Bahçelievler=-; Umraniye=-; Nilüfer=-; Üsküdar=-; Esenler=-; Sancaktepe=-; Karabağlar=-; Muratpaşa=-; Sultangazi=-; Maltepe=-; Beylikdüzü=-; Ataşehir=-; Sultanbeyli=-; Karşıyaka=-; Şişli=-; Zeytinburnu=-; Merkezefendi=-; Arnavutköy=-; Başakşehir=-; Büyükçekmece=-; Küçükçekmece=-; Fatih=-; Konak=-; Çiğli=-; Eminönü=-; Gebze=Гебзе; Gölbaşı=Гёльбашы; Aksaray=Аксарай; Adıyaman=Адыяман; Adapazarı=Адапазары; Balıkesir=Балыкесир; Osmaniye=Османие; Düzce=Дюздже; Kırıkkale=Кырыккале; Siverek=Сиверек; Aydın=Айдын; Ereğli=Эрегли; Viranşehir=Вираншехир; Erzincan=Эрзинджан; Kırşehir=Кыршехир; İnegol=Инегёль; Bingöl=Бингёль; Derince=Дериндже; Karabük=Карабюк; Ağrı=Агры; Samandağ=Самандаг; Tekirdağ=Текирдаг; Salihli=Салихлы; Silopi=Силопи; Arsuz=Арсуз; Bandırma=Бандырма; Turgutlu=Тургутлу; Iğdır=Ыгдыр; Mustafakemalpaşa=Мустафакемальпаша; Ceyhan=Джейхан; Polatlı=Полатлы; Erciş=Эрджиш; Muğla=Мугла; Körfez=Кёрфез; Çankırı=Чанкыры; Nusaybin=Нусайбин; Ünye=Унье; Söke=Сёке; Şırnak=Ширнак; Bozüyük=Бозюйюк; Afyonkarahisar=Афьонкарахисар|Афьон; Çorum=Чорум; Nizip=Низип; Gönen=Гёнен; Zile=Зиле; Zonguldak=Зонгулдак; Ayvalık=Айвалык; Kırkağaç=Кыркагач; Gölcük=Гёльджюк; Dörtyol=Дёртйол; Silivri=Силиври
DE: Saarbrücken=Саарбрюккен; Hamm=Хамм; Herne=Херне; Porz am Rhein=-; Lichterfelde=-; Koblenz=Кобленц; Bergisch Gladbach=Бергиш-Гладбах; Esslingen=Эслинген; Iserlohn=Изерлон; Rheinhausen=-; Freiburg=Фрайбург; Ahlen=Ален; Brandenburg an der Havel=Бранденбург-на-Хафеле; Frankfurt (Oder)=Франкфурт-на-Одере; Ludwigsburg=Людвигсбург; Kempten (Allgäu)=Кемптен; Schwäbisch Gmünd=Швебиш-Гмюнд; Bad Salzuflen=Бад-Зальцуфлен; Bad Homburg vor der Höhe=Бад-Хомбург; Lahr=Лар; Ravensburg=Равенсбург; Aalen=Ален; Eschweiler=Эшвайлер; Rastatt=Раштатт; Buchholz in der Nordheide=Буххольц-ин-дер-Нордхайде; Bad Kreuznach=Бад-Кройцнах
ES: L'Hospitalet de Llobregat=Оспиталет-де-Льобрегат|Оспиталет; Sant Martí=-; Ciudad Lineal=-; Chamartín=-; Terrassa=Таррасса; Jerez de la Frontera=Херес-де-ла-Фронтера|Херес; Sabadell=Сабадель; Santa Cruz de Tenerife=Санта-Крус-де-Тенерифе|Тенерифе; Almería=Альмерия; Alcalá de Henares=Алькала-де-Энарес; Castelló de la Plana=Кастельон-де-ла-Плана; Logroño=Логроньо; La Laguna=Сан-Кристобаль-де-ла-Лагуна; Lleida=Льейда|Лерида; Dos Hermanas=Дос-Эрманас; Torrejón de Ardoz=Торрехон-де-Ардос; Cadiz=Кадис; Alcobendas=Алькобендас; Ourense=Оренсе; Barakaldo=Баракальдо; Santiago de Compostela=Сантьяго-де-Компостела; San Fernando=Сан-Фернандо; Roquetas de Mar=Рокетас-де-Мар; Guadalajara=Гвадалахара; Ceuta=Сеута; Melilla=Мелилья; Fuengirola=Фуэнхирола; Torremolinos=Торремолинос; Benidorm=Бенидорм; Torrevieja=Торревьеха
AZ: Yevlakh=Евлах; Mingachevir=Мингечевир; Naxçıvan=Нахичевань|Нахчыван
RO: Galaţi=Галац; Târgu Mureş=Тыргу-Муреш; Brăila=Брэила; Bacău=Бакэу; Satu Mare=Сату-Маре; Buzău=Бузэу; Râmnicu Vâlcea=Рымнику-Вылча
BY: Mazyr=Мозырь; Maladziečna=Молодечно; Rechytsa=Речица; Kobryn=Кобрин; Vaukavysk=Волковыск; Smarhon'=Сморгонь; Rahachow=Рогачёв; Svetlogorsk=Светлогорск
HU: Győr=Дьёр; Nyíregyháza=Ньиредьхаза; Székesfehérvár=Секешфехервар; Szombathely=Сомбатхей; Szolnok=Сольнок
PL: Sosnowiec=Сосновец; Mokotów=-; Praga Południe=-; Ursynów=-; Wola=-; Bielany=-; Białołeka=-; Targówek=-; Bemowo=-; Śródmieście=-; Praga Północ=-; Ochota=-; Ruda Śląska=Руда-Слёнска; Tychy=Тыхы; Zielona Góra=Зелёна-Гура; Dąbrowa Górnicza=Домброва-Гурнича; Chorzów=Хожув; Wałbrzych=Валбжих; Nowy Sącz=Новы-Сонч; Jelenia Góra=Еленя-Гура; Słupsk=Слупск
UA: Chernivtsi=Черновцы; Zhytomyr=Житомир; Kremenchuk=Кременчуг; Kropyvnytskyi=Кропивницкий|Кировоград; Bila Tserkva=Белая Церковь; Kramatorsk=Краматорск; Slovyansk=Славянск; Khrustalnyi=Хрустальный|Красный Луч; Samar=Самар|Новомосковск; Kadiyivka=Кадиевка|Стаханов; Nizhyn=Нежин; Smila=Смела; Sheptytskyi=Шептицкий|Червоноград; Dovzhansk=Должанск|Свердловск; Chornomors’k=Черноморск; Khartsyzk=Харцызск; Rubizhne=Рубежное; Lozova=Лозовая; Chystyakove=Торез|Чистяково; Enerhodar=Энергодар; Horishni Plavni=Горишние Плавни; Sorokyne=Сорокино|Краснодон; Bilhorod-Dnistrovskyi=Белгород-Днестровский; Marhanets=Марганец; Nova Kakhovka=Новая Каховка; Svitlovodsk=Светловодск; Vyshneve=Вишнёвое; Zhovti Vody=Жёлтые Воды; Varash=Вараш; Yasynuvata=Ясиноватая; Pivdenne=Южное; Sambir=Самбор; Synelnykove=Синельниково; Yany Kapu=Красноперекопск; Netishyn=Нетешин; Ivano-Frankivsk=Ивано-Франковск; Kamyanske=Каменское|Днепродзержинск; Bakhmut=Бахмут; Mykolayiv=Николаев
IT: Acilia-Castel Fusano-Ostia Antica=-; Brescia=Брешиа|Брешия; Lecce=Лечче; La Spezia=Специя; Siracusa=Сиракузы|Сиракуза; Busto Arsizio=Бусто-Арсицио; Sesto San Giovanni=Сесто-Сан-Джованни; Giugliano in Campania=Джульяно-ин-Кампания; Guidonia Montecelio=Гвидония-Монтечелио; Fuorigrotta=-; Lecco=Лекко; Como=Комо
RS: Novi Sad=Нови-Сад; Zemun=-
DK: Århus=Орхус; Aalborg=Ольборг
IE: Limerick=Лимерик; Galway=Голуэй; Waterford=Уотерфорд
BE: Charleroi=Шарлеруа; Liège=Льеж; Aalst=Алст; Deurne=-; Sint-Niklaas=Синт-Никлас; Hasselt=Хасселт
FR: Le Havre=Гавр; Cergy-Pontoise=Сержи-Понтуаз; Aix-en-Provence=Экс-ан-Прованс; Saint-Quentin-en-Yvelines=Сен-Кантен-ан-Ивелин; Le Mans=Ле-Ман; Amiens=Амьен; Villeurbanne=Виллёрбан; Besançon=Безансон; Montreuil=Монтрёй; Boulogne-Billancourt=Булонь-Бийанкур; Argenteuil=Аржантёй; Tourcoing=Туркуэн; Avignon=Авиньон; Marseille 13=-; Marseille 08=-; Marseille 15=-; Marseille 09=-; Marseille 14=-; Marseille 12=-; Marseille 11=-; Marseille 10=-; Marseille 04=-; Marseille 05=-; Marseille 03=-; Poitiers=Пуатье; La Rochelle=Ла-Рошель; Béziers=Безье; Valence=Валанс; Chambéry=Шамбери; Troyes=Труа; Antony=Антони; Villeneuve-d'Ascq=Вильнёв-д’Аск; Mérignac=Мериньяк; Quimper=Кемпер; Ajaccio=Аяччо; Bastia=Бастия; Annecy=Анси; Mulhouse=Мюлуз
NL: Haarlem=Харлем; 's-Hertogenbosch=Хертогенбос|Ден-Бос; Zaanstad=Занстад; Hoofddorp=Хофддорп; Almere Stad=Алмере; Leeuwarden=Леуварден; Dordrecht=Дордрехт; Zoetermeer=Зутермер; Heerlen=Херлен
CZ: Liberec=Либерец; Hradec Králové=Градец-Кралове; Ústí nad Labem=Усти-над-Лабем; Olomouc=Оломоуц; Karlovy Vary=Карловы Вары; Pilsen=Пльзень
BG: Stara Zagora=Стара-Загора; Burgas=Бургас
GR: Peristéri=Перистери; Kallithéa=Калифея; Acharnés=Ахарне; Pátra=Патры|Патра; Ródos=Родос; Chaniá=Ханья; Irákleion=Ираклион
AT: Salzburg=Зальцбург; Graz=Грац
LT: Klaipėda=Клайпеда; Šiauliai=Шяуляй; Panevėžys=Паневежис
BA: Banja Luka=Баня-Лука
AL: Vlorë=Влёра; Shkodër=Шкодер
PT: Setúbal=Сетубал; Viseu=Визеу; Cacém=Касен; Faro=Фару
SE: Örebro=Эребру; Sollentuna=Соллентуна; Umeå=Умео; Luleå=Лулео; Borås=Бурос; Halmstad=Хальмстад; Huddinge=Худдинге; Växjö=Векшё
MD: Bălţi=Бельцы; Bender=Бендеры; Comrat=Комрат
CH: Lausanne=Лозанна; Luzern=Люцерн; St. Gallen=Санкт-Галлен; Lugano=Лугано
TR: Kuşadası=Кушадасы; Fethiye=Фетхие; Bergama=Бергама; Alaşehir=Алашехир; Ürgüp=Ургюп
UZ: Oltinko‘l=Алтынкуль; Chortoq=Чартак; Kosonsoy=Касансай; Novyy Turtkul’=Турткуль; G’ijduvon Shahri=Гиждуван; Paxtaobod=Пахтаабад; To‘rqao‘rg‘on=Туракурган; Bulung’ur Shahri=Булунгур; Toshbuloq=Ташбулак; Yangiqo‘rg‘on=Янгикурган; Shovot=Шават; Shofirkon Shahri=Шафиркан; Haqqulobod=Хаккулабад; Qo‘rg‘ontepa=Кургантепа; Oltiariq=Алтыарык; Sho‘rchi=Шурчи; Zomin Shaharchasi=Заамин; Boysun=Байсун; G’allaorol Shahri=Галляарал; G‘uzor=Гузар; Chinobod=Чинабад; Chinoz=Чиназ; Juma Shahri=Джума; Paxtakor Shahri=Пахтакор; Kirguli=-; Xo‘jaobod=Ходжаабад; Bo‘ka=Бука; Chiroqchi=Чиракчи; Toshloq=Ташлак; Do’stlik Shahri=Дустлик; Vobkent Shahri=Вабкент; Qo’shko’pir=Кошкупыр; Hazorasp=Хазарасп; Chelak=Челек; Muborak=Мубарек; Nurota=Нурата; Xonobod=Ханабад; Piskent=Пскент; Dashtobod=Даштабад; Bektemir=-; Pop=Пап; Salor=Салар; Kitob=Китаб; Yangirabot=Янгирабат
TJ: Shahriston=Шахристан; Boshkengash=Бошкенгаш; Hulbuk=Хулбук; Istiqlol=Истиклол|Табошар; Zarhalol=Зархалол; Khorugh=Хорог
TM: Magdanly=Магданлы; Görogly=Гёроглы; Saýat=Саят; Änew=Аннау; Gazojak=Газаджак; Abadan=Абадан|Безмеин; Bereket=Берекет|Казанджик; Çaşgyn=Чашгын; Bäherden=Бахерден
RU: Rossosh’=Россошь; Zelenograd=Зеленоград; Troitsk=Троицк; Lesnoy=Лесной; Talnakh=Талнах; Sestroretsk=Сестрорецк; Rostov Veliky=Ростов; Kronstadt=Кронштадт; Adler=Адлер; Klimovsk=Климовск; Peterhof=Петергоф; Zarechnyy=Заречный
GE: Zugdidi=Зугдиди; Gori=Гори; Poti=Поти; Sokhumi=Сухум|Сухуми; Tskhinvali=Цхинвал
XK: Ferizaj=Феризай; Gjilan=Гнилане; Pejë=Печ
MK: Bitola=Битола; Tetovo=Тетово; Kumanovo=Куманово; Ohrid=Охрид
US: Philadelphia=Филадельфия; San Francisco=Сан-Франциско; Boston=Бостон; San Diego=Сан-Диего; Dallas=Даллас; Detroit=Детройт; Seattle=Сиэтл; Miami=Майами; Las Vegas=Лас-Вегас; Denver=Денвер; Minneapolis=Миннеаполис; Atlanta=Атланта; Phoenix=Финикс; San Antonio=Сан-Антонио; San Jose=Сан-Хосе; Austin=Остин; Columbus=Колумбус; Sacramento=Сакраменто; Portland=Портленд; Manhattan=-; The Bronx=-; Staten Island=-; Brooklyn=-; Queens=-; Jersey City=Джерси-Сити; New Orleans=Новый Орлеан; Kansas City=Канзас-Сити; Cleveland=Кливленд; Pittsburgh=Питтсбург; Cincinnati=Цинциннати; Orlando=Орландо; Tampa=Тампа; Charlotte=Шарлотт; Baltimore=Балтимор; Milwaukee=Милуоки; Houston=Хьюстон
CA: Montréal=Монреаль; Vancouver=Ванкувер; Calgary=Калгари; Edmonton=Эдмонтон; Winnipeg=Виннипег; Mississauga=Миссиссога
AU: Brisbane=Брисбен; Perth=Перт; Adelaide=Аделаида
JP: Kyoto=Киото; Kobe=Кобе; Hiroshima=Хиросима; Fukuoka=Фукуока
EG: Alexandria=Александрия; Port Said=Порт-Саид; Suez=Суэц; Luxor=Луксор; Aswan=Асуан; Hurghada=Хургада
MA: Fès=Фес; Marrakesh=Марракеш; Tangier=Танжер; Agadir=Агадир
DZ: Oran=Оран; Constantine=Константина
IQ: Al Başrah=Басра; Mosul=Мосул; Erbil=Эрбиль; Najaf=Эн-Наджаф; Karbala=Кербела; Kirkuk=Киркук; Sulaymaniyah=Сулеймания
IR: Mashhad=Мешхед; Isfahan=Исфахан; Shiraz=Шираз; Tabriz=Тебриз; Qom=Кум; Ahvaz=Ахваз
SY: Homs=Хомс; Ḩamāh=Хама; Latakia=Латакия
PS: Gaza=Газа; Hebron=Хеврон; Nablus=Наблус; Khan Yunis=Хан-Юнис
AF: Kandahār=Кандагар; Herāt=Герат; Mazār-e Sharīf=Мазари-Шариф; Kunduz=Кундуз
PK: Islamabad=Исламабад; Karachi=Карачи; Lahore=Лахор; Peshawar=Пешавар; Quetta=Кветта
CN: Ürümqi=Урумчи; Kashgar=Кашгар; Hotan=Хотан; Yining=Кульджа
TH: Phuket=Пхукет; Pattaya=Паттайя
AE: Jebel Ali=-; Dayrah=-
MN: Ulan Bator=Улан-Батор
`
const more = new Map(MORE.trim().split('\n').flatMap(row => { const [land, rest] = row.split(': '); return rest!.split('; ').map(pair => { const i = pair.indexOf('='); return [`${land}:${pair.slice(0, i)}`, pair.slice(i + 1)] as const }) }))
const given = (c: Raw) => NAMES[c.geonameid] ?? more.get(`${c.countrycode}:${c.name}`)
const LETTERS: Record<string, string> = {а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ы: 'y', э: 'e', ю: 'yu', я: 'ya'}
const roman = (s: string) => [...s.toLowerCase()].map(c => LETTERS[c] ?? (/[ъь]/.test(c) ? '' : c)).join('')
const LATIN: Record<string, string> = {ß: 'ss', ø: 'o', ł: 'l', ı: 'i', đ: 'd', æ: 'e'}
const latin = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’‘]/g, '').replace(/[ßøłıđæ]/g, c => LATIN[c]!)
function distance(a: string, b: string) {
  let row = Array.from({length: b.length + 1}, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))); row = next }
  return row.at(-1)!
}
/** Только русские буквы, без болгарских и сербских «йо», «ъ» и без украинских «ськ». */
const russian = (a: string) => /^[А-ЯЁ][А-Яа-яЁё -]+$/.test(a) && a !== a.toUpperCase() && !/[бвгджзклмнпрстфхцчшщ]ъ[^еёюя]|ъ$|^ъ|йо|ьо|[сц]ьк| (ош|хот|шаары|куорат|хош)$|^Вилояти|общин|општин|област|район/.test(a)
const STRICT = new Set(['RU', 'BY', 'UA', 'UZ', 'TJ', 'TM', 'TR', 'AZ'])
/** Чем меньше, тем больше похоже на русское имя этого города. */
function score(a: string, c: Raw) {
  const n = (re: RegExp) => a.match(re)?.length ?? 0
  return distance(roman(a), latin(c.name)) / Math.max(3, c.name.length) - .06 * n(/ь/g) - .03 * n(/(.)\1/g) - .05 * n(/[ёю]/g)
    + (/^Е/.test(a) && /^[EÄÉÖ]/.test(c.name) && !STRICT.has(c.countrycode) ? .4 : 0) + (STRICT.has(c.countrycode) ? 0 : .12 * n(/[бвгджзклмнпрстфхцчшщ]э|дз|[рцшжч]ы(?!й)/g)) + (/[жшчщ]ы|ше$/.test(a) ? .08 : 0) + (c.countrycode === 'UA' && /[иі]в$|^Кы|иця$/.test(a) ? .3 : 0) + (/[нл]ьск$/.test(a) && c.countrycode === 'RU' && !/ельск$|ольск$|альск$|ульск$|ильск$/.test(a) ? .3 : 0)
}
const capital = new Map<string, Raw>()
for (const c of raw) if (latin(lands[c.countrycode]?.capital ?? '') === latin(c.name) && (capital.get(c.countrycode)?.population ?? -1) < c.population) capital.set(c.countrycode, c)
/** Район города или место, о котором известно только имя латиницей: скорее всего тоже район. */
const part = (c: Raw) => given(c) === '-' || !given(c) && (kinds[c.geonameid] === 'PPLX' || (!kinds[c.geonameid] && (EUROPE.has(c.countrycode) || !c.alternatenames.some(russian))))
/** Город России по списку: рядом и похож по имени. */
const inRussia = (c: Raw) => russia.filter(r => Math.hypot(r.coords.lat - c.latitude, (r.coords.lon - c.longitude) * Math.cos(c.latitude / 57.3)) < .25).map(r => ({name: r.name, far: distance(roman(r.name), latin(c.name)) / c.name.length})).sort((a, b) => a.far - b.far).find(r => r.far < .5)?.name
const chosen = raw.filter(c => !OWN.has(c.countrycode) && !SKIP.has(c.geonameid) && !/^Sector \d/.test(c.name) && !part(c) && (c.countrycode !== 'RU' || given(c) || inRussia(c))
  && (c.population >= (EUROPE.has(c.countrycode) ? 30_000 : NEAR.has(c.countrycode) ? 15_000 : 200_000) || capital.get(c.countrycode) === c || c.geonameid in NAMES)).sort((a, b) => b.population - a.population)
/** Новые имена поясов старые телефоны не знают, старые имена понимают все. */
const ZONES: Record<string, string> = {'Europe/Kyiv': 'Europe/Kiev', 'America/Nuuk': 'America/Godthab', 'America/Ciudad_Juarez': 'America/Denver', 'America/Coyhaique': 'America/Punta_Arenas', 'Pacific/Kanton': 'Pacific/Enderbury', 'Asia/Qostanay': 'Asia/Qyzylorda'}
const zone = (c: Raw) => ZONES[c.timezone] ?? c.timezone
const zones = [...new Set(chosen.map(zone))].sort(), at = (n: number) => Math.round(n * 1000) / 1000
const names = (lang: string) => { const say = new Intl.DisplayNames([lang], {type: 'region'}); return (code: string) => say.of(code) ?? code }, ru = names('ru'), ky = names('ky')
const cities = chosen.map(c => {
  const own = given(c)?.split('|') ?? (c.countrycode === 'RU' ? [inRussia(c)!] : null) ?? c.alternatenames.filter(russian).sort((a, b) => score(a, c) - score(b, c)).slice(0, 1), [title = c.name, ...more] = own
  return [c.geonameid, title, title === c.name ? '' : c.name, c.countrycode, at(c.latitude), at(c.longitude), zones.indexOf(zone(c)), ...more]
})
const codes = [...new Set(chosen.map(c => c.countrycode))].sort()
/** Столицы стран Европы. Зависимые земли сюда не входят. */
const europe = [...capital.values()].filter(c => EUROPE.has(c.countrycode) && !['FO', 'GI', 'GG', 'JE', 'IM', 'AX', 'SJ'].includes(c.countrycode)).map(c => c.geonameid).sort((a, b) => a - b)
writeFileSync('src/data/cities.world.json', JSON.stringify({zones, capitals: europe, countries: Object.fromEntries(codes.map(k => [k, [ru(k), ky(k)]])), cities}))
console.log(cities.length, 'городов,', cities.filter(c => c[2] !== '').length, 'с русским именем')
const used = new Set(chosen.map(c => `${c.countrycode}:${c.name}`))
for (const key of more.keys()) if (more.get(key) !== '-' && !used.has(key)) console.log('в списке нет:', key)
