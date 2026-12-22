// Preliminary estimate for Clinic Assistant: renders presentation/clinic-assistant-kp.html and Clinic-Assistant-KP.pdf (1920×1080 pages).
// Usage: node presentation/build-clinic-assistant-kp.mjs <preview-dir>
// Written for the project partner and the clinic-network owner: three scenarios with hours, money, team, risks and monthly upkeep.
// Sources: the talks with Clinic №1 and Clinic 2, the Russian market examples, and the ClinicAssistant_ocenka brief.
// Prices are computed from the hour estimates below: edit RATE / hours and rebuild.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const R = '/Users/thesimakov/Documents/GitHub/smkv'
const OUT = path.join(R, 'presentation')
const rel = (p) => path.relative(OUT, path.join(R, p))

const RATE = 2000 // ₽ per hour
const DATE = '22 декабря 2026'
const SUPPORT_RATE = RATE // support hours are billed at the same rate

const NB = ' '
const fmt = (n) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, NB)
const rub = (h) => `${fmt(h * RATE)}${NB}₽`
const money = (n) => `${fmt(n)}${NB}₽`
const thousands = (a, b) => `${fmt(a / 1000)}–${fmt(b / 1000)}${NB}тыс.${NB}₽`

// Logo artwork (SIMAKOOV with ∞) straight from the site source.
const art = fs.readFileSync(path.join(R, 'src/components/logoArtwork.ts'), 'utf8')
const letters = [...art.matchAll(/^\s+'(M[^']+)',$/gm)].map((m) => m[1])
const infPath = art.match(/LOGO_INFINITY =\s*'([^']+)'/)[1]
const logo = (h, text, inf) =>
  `<svg class="logo" style="height:${h}px" viewBox="0 0 400 55" xmlns="http://www.w3.org/2000/svg">${letters
    .map((d) => `<path d="${d}" fill="${text}"/>`)
    .join('')}<path d="${infPath}" fill="${inf}"/></svg>`
const logoDark = (h) => logo(h, '#F1F7F6', '#c4ee18')
const logoLight = (h) => logo(h, '#0B1D26', '#0F6E78')

const check = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const spark = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4L3.5 11l6.4-2.1z" fill="currentColor"/></svg>`

// ---------------- scenarios ----------------
// modules: [what is built, in plain words, hours, is AI]
// monthly: [support hours, servers from–to ₽, AI from–to ₽]
const scenarios = [
  {
    key: 'mvp', n: 1, title: 'MVP', sub: 'Первая версия',
    who: 'Обе клиники на старте: база и рассылки для Клиники №1, ИИ-консультант ДМС для Клиники 2. Данные — из выгрузки МИС, запись — через администратора.',
    weeks: 8,
    team: ['Менеджер-аналитик', 'Фулстек-разработчик', 'ИИ-инженер (частично)', 'Тестировщик (частично)'],
    monthly: [10, 10000, 15000, 5000, 10000],
    modules: [
      ['Проектирование', 'Сценарии и экраны вместе с клиниками', 16],
      ['Доступы и согласия', 'Готовый вход, роли, 152‑ФЗ', 24],
      ['База и сегменты', 'Импорт из Excel: диагноз, сезон, давность', 45],
      ['Рассылки', 'Email, SMS, бот в Max и Telegram', 40],
      ['Обратная связь 1–5', '5 → Яндекс Карты и 2ГИС, ниже → админу', 25],
      ['Поводы для связи', 'Спасибо, день рождения, сезон', 25],
      ['Панель клиники', 'Кампании, отзывы, обращения, заявки', 30],
      ['Серверы в РФ', 'Защита и резервные копии', 15],
      ['Тестирование и запуск', 'В двух клиниках, управление проектом', 35],
      ['ИИ-консультант ДМС в личном кабинете', 'Подсказывает, к какому врачу идти, и передаёт заявку на запись администратору. Диагнозы не ставит', 70, true],
    ],
  },
  {
    key: 'ext', n: 2, title: 'Расширенная', sub: 'Поверх MVP',
    who: 'Подключение к МИС и запись прямо в расписание, ИИ знает клинику целиком, кампании считают деньги.',
    weeks: 14,
    team: ['Менеджер проекта', '1–2 бэкенд-разработчика', 'Фронтенд-разработчик', 'ИИ-инженер', 'Тестировщик'],
    monthly: [30, 20000, 30000, 10000, 25000],
    modules: [
      ['Связь с МИС и события', 'Спасибо и напоминания — сами, по визитам', 90],
      ['Запись в расписание', 'ИИ записывает сам, без администратора', 40],
      ['Роли и журнал действий', 'Тонкие права, аудит для проверок', 30],
      ['Сезонные циклы сами', 'Аллергия: весна → осень → зима АСИТ', 40],
      ['Расширенная сегментация', 'Сочетания условий, порог бонусов', 50],
      ['Аналитика кампаний', 'Доставлено → записались → выручка', 120],
      ['Дополнительные каналы', 'Push в кабинете, ВКонтакте', 60],
      ['Чек-апы для компаний', 'Стационар и заявки компаний Севера', 40],
      ['Тестирование и управление', 'На реальных кампаниях клиник', 70],
      ['ИИ знает всю клинику', 'База знаний: врачи, услуги, цены и подготовка к процедурам. Клиника правит её сама', 120, true],
      ['ИИ-навигатор в мессенджере', 'Запись и ответы 24/7 без входа в личный кабинет', 60, true],
    ],
  },
  {
    key: 'dev', n: 3, title: 'Развитие', sub: 'Поверх расширенной',
    who: 'Медицинские документы, годовые планы, контроль назначений и кабинеты для менеджеров и компаний.',
    weeks: 14,
    team: ['Менеджер проекта', '2 бэкенд-разработчика', 'Фронтенд-разработчик', 'ИИ-инженер', 'Тестировщик', 'Врач-эксперт клиники'],
    monthly: [40, 30000, 45000, 20000, 40000],
    modules: [
      ['Загрузка документов', 'Анализы, УЗИ, заключения, OCR', 120],
      ['Годовой план', 'Лечение или профилактика на год', 80],
      ['Контроль назначений', 'Лекарства, диета, активность', 100],
      ['Кабинет менеджера', 'VIP: задачи, кто не отвечает', 100],
      ['Кабинет компании ДМС', 'HR видит программы и чек-апы', 80],
      ['Дополнительные интеграции', 'Лаборатории, телефония, отзывы', 80],
      ['Тестирование и управление', 'Ответы ИИ проверяют врачи', 100],
      ['Предварительный разбор документов', 'ИИ отмечает «красные флаги» и готовит вопросы к врачу. Решение и ответственность — за врачом', 200, true],
    ],
  },
]

const hours = (s) => s.modules.reduce((a, m) => a + m[2], 0)
let acc = 0
for (const s of scenarios) {
  s.h = hours(s)
  acc += s.h
  s.cum = acc
  const [sh, srvA, srvB, aiA, aiB] = s.monthly
  s.monthA = sh * SUPPORT_RATE + srvA + aiA
  s.monthB = sh * SUPPORT_RATE + srvB + aiB
}
let wk = 0
for (const s of scenarios) { s.from = wk; wk += s.weeks; s.to = wk }

// ---------------- slides ----------------
const slides = []
let page = 0
const frame = (label) => {
  page++
  return `<header class="top">${logoLight(24)}<span class="lbl">${label}</span></header>
  <footer class="bot"><span>Clinic Assistant · предварительная оценка</span><span>${page} из @TOTAL@</span></footer>`
}

// 1. Cover
page++
slides.push(`<section class="slide dark cover">
  <div class="halo"></div>
  <div class="cover-chat">
    <div class="msg them">Здравствуйте, Анна! Вы у нас по ДМС. Подскажу, к какому врачу записаться.</div>
    <div class="msg me">Болит спина после смены, к кому идти?</div>
    <div class="msg them">Начните с терапевта, он направит дальше. Свободно завтра в 8:30 или в 18:00.</div>
    <div class="msg me">В 18:00</div>
    <div class="msg them">Записала. Напомню за день и за два часа.</div>
  </div>
  <div class="cover-body">
    ${logoDark(44)}
    <p class="kicker">Clinic Assistant · предварительная оценка</p>
    <h1 class="mega">Пациент на связи<br><span class="mint">между визитами</span></h1>
    <p class="lead">Три сценария первой версии: часы, деньги, команда, риски и обслуживание. Цифры для разговора с собственником.</p>
  </div>
  <footer class="bot"><span>Александр Симаков, студия SIMAKOOV</span><span>${DATE}</span></footer>
</section>`)

// 2. What we heard
slides.push(`<section class="slide">
  ${frame('Что услышали')}
  <h2 class="h2">Две клиники — одна потребность</h2>
  <p class="lead dim" style="max-width:1300px;margin-top:20px">Держать связь с пациентом между приёмами и убрать ручную работу.</p>
  <div class="two">
    <div class="card">
      <p class="tag">Клиника №1 · МИС «Архимед»</p>
      <b class="card-h">Вернуть пациента вовремя</b>
      <ul class="dash">
        <li>Excel из МИС, коды диагнозов и рассылка — всё вручную</li>
        <li>Номер блокируют за рассылки, конверсия ниже 3–5${NB}%</li>
        <li>Аллергики забывают: весна → осень → зима → весна</li>
        <li>Отзывы и жалобы никто не собирает системно</li>
      </ul>
    </div>
    <div class="card">
      <p class="tag">Клиника 2 · МИС на «1С»</p>
      <b class="card-h">Довести ДМС-пациента до врача</b>
      <ul class="dash">
        <li>Сотрудник завода с ДМС не знает, к кому записаться</li>
        <li>Запись только через колл-центр — неудобно</li>
        <li>Стационар чек-апов нужно заполнять, в том числе клиентами с Севера</li>
        <li>Назначения контролируют звонками, до пациента не дозвониться</li>
      </ul>
    </div>
  </div>
</section>`)

// 3. Market
slides.push(`<section class="slide">
  ${frame('Рынок')}
  <h2 class="h2">Крупные сети уже так делают</h2>
  <p class="lead dim" style="max-width:1300px;margin-top:20px">Мы предлагаем то же частной клинике — без своего IT-отдела и бюджета федеральной сети.</p>
  <div class="two">
    <div class="card">
      <p class="tag">АО «Медицина», Москва · ИИ-ассистент «София»</p>
      <div class="stats"><div><b>80${NB}%</b><span>записей на диагностику бот доводит до конца без оператора</span></div><div><b>−43${NB}%</b><span>критических ошибок операторов после речевой аналитики</span></div></div>
      <p class="card-p">Ассистент отвечает по данным пациента, предлагает запись только с подтверждения, диагнозы не ставит. Данные и модель — в России.</p>
    </div>
    <div class="card">
      <p class="tag">«Полимедика», 12 клиник · платформа «Диалог»</p>
      <div class="stats"><div><b>24/7</b><span>регистратура работает круглосуточно без новых сотрудников</span></div><div><b>15+</b><span>сценариев: запись, перенос, напоминания, вызов врача, чек-апы</span></div></div>
      <p class="card-p">Робот связан с МИС: видит расписание, записывает сам, напоминает за день и зовёт на профилактику.</p>
    </div>
  </div>
</section>`)

// 4. One core, two faces
slides.push(`<section class="slide">
  ${frame('Как устроено')}
  <h2 class="h2">Одно ядро — два лица</h2>
  <p class="lead dim" style="max-width:1300px;margin-top:20px">Ядро пишем заново и общее для всех клиник. Новая клиника или МИС — это новый адаптер, а не новый продукт.</p>
  <div class="arch">
    <div class="face"><p class="tag">Контур «1»</p><b>Коммуникации и база</b><span>Сегменты, рассылки, обратная связь, отзывы</span></div>
    <div class="face ai"><p class="tag">Контур «2»</p><b>ИИ-консультант ДМС</b><span>Навигация к врачу и запись на приём</span></div>
    <div class="core">
      <p class="tag">Общее ядро</p>
      <div class="core-grid">
        <span>Клиники, роли, доступы</span><span>Профиль пациента и согласия</span><span>Сценарии «событие → действие»</span>
        <span>Панель клиники и аналитика</span><span>Журнал действий, 152-ФЗ</span><span>Серверы в России</span>
      </div>
    </div>
    <div class="mis"><b>Адаптеры МИС</b><span>«Архимед» · «1С» · следующие МИС</span></div>
  </div>
</section>`)

// 5–7. Scenarios
for (const s of scenarios) {
  const add = s.n > 1
  slides.push(`<section class="slide">
  ${frame(`Сценарий ${s.n}`)}
  <div class="prod">
    <div class="prod-left">
      <span class="url">Сценарий ${s.n} · ${s.sub}</span>
      <h2 class="h2">${s.title}</h2>
      <p class="who">${s.who}</p>
      <div class="price">
        <div class="price-main">${add ? '+' : ''}${rub(s.h)}</div>
        <div class="price-sub">${fmt(s.h)} часов · ${s.weeks} недель</div>
        ${add ? `<div class="price-cum">Вместе с предыдущими: <b>${rub(s.cum)}</b></div>` : ''}
      </div>
    </div>
    <div class="prod-right">
      <p class="list-title">Что входит</p>
      <ul class="gets">${s.modules
        .map((m) => `<li class="${m[3] ? 'ai' : ''}"><i>${m[3] ? spark : check}</i><div><b>${m[0]}</b><span>${m[1]}</span></div><em>${m[2]}${NB}ч</em></li>`)
        .join('')}</ul>
    </div>
  </div>
</section>`)
}

// 8. Three numbers
slides.push(`<section class="slide">
  ${frame('Три цифры')}
  <h2 class="h2">Три цифры для собственника</h2>
  <div class="tri">
    ${scenarios
      .map(
        (s) => `<div class="tri-card${s.n === 1 ? ' hot' : ''}">
      <p class="tag">Сценарий ${s.n}</p>
      <b class="tri-name">${s.title}</b>
      <div class="tri-sum">${rub(s.cum)}</div>
      <p class="tri-line">${fmt(s.cum)} часов ${s.n > 1 ? 'всего' : ''}</p>
      <p class="tri-line">${s.n > 1 ? `этап: +${rub(s.h)}, ${s.weeks} недель` : `${s.weeks} недель до запуска`}</p>
      <hr>
      <p class="tri-line"><span>Обслуживание</span><b>${thousands(s.monthA, s.monthB)} в месяц</b></p>
    </div>`,
      )
      .join('')}
  </div>
  <p class="foot-note">Расчёт: ${fmt(RATE)}${NB}₽ за час работы. Каждая следующая цифра включает предыдущие этапы. Подключение к «Архимеду» и «1С» не входит — считаем после техобследования. Точность предварительной оценки ±20${NB}%.</p>
</section>`)

// 9. MIS integration — what public sources say about each MIS (checked 22.12.2026)
slides.push(`<section class="slide">
  ${frame('Интеграция с МИС')}
  <h2 class="h2">API у обеих МИС есть</h2>
  <p class="lead dim" style="max-width:1500px;margin-top:20px">MVP работает на выгрузке из МИС, подключение нужно со сценария 2. Доступ выдаёт разработчик МИС, поэтому считаем его отдельно, после техобследования.</p>
  <div class="mis-grid">
    <div class="card">
      <p class="tag">«Архимед+» · Клиника №1</p>
      <ul class="dash">
        <li><b>Открытый REST API</b>, версия 4, ответы в JSON</li>
        <li>Готовые связки с ПроДокторов, СберЗдоровье, Medflex, Битрикс24</li>
        <li><b>Уточнить:</b> отдаёт ли коды диагнозов, создаёт ли запись, цена ключа</li>
      </ul>
    </div>
    <div class="card">
      <p class="tag">«1С» · Клиника 2</p>
      <ul class="dash">
        <li>У «1С:Медицина. Поликлиника» есть <b>REST- и веб-сервисы</b></li>
        <li>Недостающее дописывается HTTP-сервисом внутри 1С</li>
        <li><b>Уточнить:</b> какая именно конфигурация стоит у клиники</li>
      </ul>
    </div>
    <div class="card">
      <p class="tag">Если API не хватит</p>
      <ul class="dash">
        <li><b>Выгрузка по расписанию</b> — раз в час или сутки</li>
        <li><b>Локальный агент</b> в сети клиники</li>
        <li><b>Импорт Excel</b> на старте; запись — заявкой администратору</li>
      </ul>
    </div>
  </div>
  <div class="mis-cost">
    <div><p>«Архимед+»</p><b>${thousands(60 * RATE, 100 * RATE)}</b><span>60–100 ч · API и готовые интеграции уже есть</span></div>
    <div><p>«1С»</p><b>${thousands(80 * RATE, 160 * RATE)}</b><span>80–160 ч · зависит от конфигурации и доработок в 1С</span></div>
  </div>
  <p class="foot-note">До техобследования клиники запрашивают у разработчиков МИС документацию API и тестовый ключ. Данные из открытых источников на ${DATE}.</p>
</section>`)

// 10. Ready vs built, team
const ready = [
  ['Языковая модель', 'YandexGPT или GigaChat — данные пациентов не уходят за границу'],
  ['SMS и почта', 'Российские шлюзы рассылок со статусами доставки'],
  ['Мессенджеры', 'Официальные боты Max и Telegram — без блокировок номера'],
  ['Вход и роли', 'Готовый сервер авторизации вместо самописного'],
  ['Серверы', 'Облако в РФ с аттестацией под персональные данные'],
  ['Распознавание документов', 'Готовый OCR-сервис — для сценария 3'],
]
const build = [
  'Ядро: клиники, профиль, сценарии «событие → действие»',
  'Сегментация и конструктор кампаний',
  'Виджет-консультант и правила маршрутизации',
  'Адаптеры к МИС',
  'Панель клиники и аналитика',
]
slides.push(`<section class="slide">
  ${frame('Готовое и своё')}
  <h2 class="h2">Что берём готовым, что пишем</h2>
  <div class="rb">
    <div>
      <p class="list-title">Берём готовое — платим по тарифу</p>
      <ul class="hl">${ready.map((x) => `<li><i>${check}</i><div><b>${x[0]}</b><span>${x[1]}</span></div></li>`).join('')}</ul>
    </div>
    <div>
      <p class="list-title">Пишем сами — это и есть продукт</p>
      <ul class="hl own">${build.map((x) => `<li><i>${spark}</i><div><b>${x}</b></div></li>`).join('')}</ul>
      <p class="list-title" style="margin-top:36px">Команда MVP</p>
      <p class="team">${scenarios[0].team.map((t) => `<span>${t}</span>`).join('')}</p>
    </div>
  </div>
</section>`)

// 11. Risks
const risks = [
  ['МИС не отдаёт данные', 'Техобследование до старта, импорт Excel как запасной путь'],
  ['Блокировки рассылок', 'Только официальные каналы, согласия пациентов, лимиты и отписка'],
  ['Закон о рекламе и 152-ФЗ', 'Рекламные рассылки — только с согласия, данные — в России'],
  ['Ответственность ИИ', 'ИИ не ставит диагноз, при риске передаёт врачу или оператору'],
  ['Личный кабинет чужой', 'Встраивание виджета зависит от разработчика ЛК — проверяем заранее'],
  ['Правила площадок отзывов', 'Просим отзыв у всех, а не только у довольных, иначе Яндекс и 2ГИС могут снять отзывы'],
]
slides.push(`<section class="slide">
  ${frame('Риски')}
  <h2 class="h2">Что может увеличить сроки и бюджет</h2>
  <div class="risks">${risks.map((r, i) => `<div><span class="rn">${i + 1}</span><b>${r[0]}</b><p>${r[1]}</p></div>`).join('')}</div>
</section>`)

// 12. Monthly
slides.push(`<section class="slide">
  ${frame('Обслуживание')}
  <h2 class="h2">Обслуживание в месяц</h2>
  <table class="mt">
    <thead><tr><th></th>${scenarios.map((s) => `<th>${s.title}</th>`).join('')}</tr></thead>
    <tbody>
      <tr><td><b>Поддержка и обновления</b><span>Исправления, мелкие доработки, обновления</span></td>${scenarios.map((s) => `<td>${s.monthly[0]}${NB}ч · ${money(s.monthly[0] * SUPPORT_RATE)}</td>`).join('')}</tr>
      <tr><td><b>Серверы в России</b><span>С аттестацией под персональные данные</span></td>${scenarios.map((s) => `<td>${thousands(s.monthly[1], s.monthly[2])}</td>`).join('')}</tr>
      <tr><td><b>Работа ИИ</b><span>Зависит от числа диалогов и документов</span></td>${scenarios.map((s) => `<td>${thousands(s.monthly[3], s.monthly[4])}</td>`).join('')}</tr>
      <tr class="sum"><td><b>Итого в месяц</b></td>${scenarios.map((s) => `<td>${thousands(s.monthA, s.monthB)}</td>`).join('')}</tr>
    </tbody>
  </table>
  <p class="foot-note">Отдельно, по факту и по тарифу канала: SMS (около 3–5${NB}₽ за сообщение), платные мессенджер-рассылки, доступ к API МИС, если разработчик МИС берёт за него плату.</p>
</section>`)

// 13. Timeline
const months = Math.ceil(wk / 4.33)
const bars = [
  ['Техобследование МИС', 0, 3],
  ...scenarios.map((s) => [`${s.n}. ${s.title}`, s.from, s.to]),
  ['Подключение МИС', scenarios[1].from, scenarios[1].from + 8],
]
slides.push(`<section class="slide">
  ${frame('Сроки')}
  <h2 class="h2">Когда будет готово</h2>
  <div class="miles">
    ${scenarios.map((s) => `<div><b>${String(Math.round((s.to / 4.33) * 2) / 2).replace('.', ',')} мес.</b><span>${s.n === 1 ? 'MVP в двух клиниках' : s.n === 2 ? 'расширенная версия' : 'документы и сопровождение'}</span></div>`).join('')}
  </div>
  <div class="gantt">
    <div class="g-months" style="grid-template-columns:340px repeat(${months},1fr)"><span></span>${Array.from({ length: months }, (_, m) => `<span>${m + 1}</span>`).join('')}</div>
    ${bars.map((b) => `<div class="g-row"><span>${b[0]}</span><div class="g-track" style="background:repeating-linear-gradient(90deg,var(--line) 0 1px,transparent 1px calc(100%/${months}))"><i style="left:${(b[1] / (months * 4.33)) * 100}%;width:${((b[2] - b[1]) / (months * 4.33)) * 100}%"></i></div></div>`).join('')}
  </div>
  <p class="foot-note">Месяцы от старта работ. Каждый следующий сценарий можно не запускать — решение принимается после итогов предыдущего.</p>
</section>`)

// 14. Next step
page++
slides.push(`<section class="slide dark contact">
  <div class="halo"></div>
  <div class="cover-body">
    ${logoDark(44)}
    <h2 class="mega" style="margin-top:96px">Начнём<br>с <span class="mint">техобследования</span></h2>
    <p class="lead">Неделя на «Архимед» и «1С»: смотрим, что отдают МИС, и фиксируем цену MVP до старта разработки.</p>
    <div class="contacts">
      <div><span>Почта</span><b>thesimakov@gmail.com</b></div>
      <div><span>Telegram</span><b>t.me/simakoov</b></div>
      <div><span>Сайт</span><b>simakoov.ru</b></div>
    </div>
  </div>
  <footer class="bot"><span>Александр Симаков, студия SIMAKOOV</span><span>${page} из ${page}</span></footer>
</section>`)

const TOTAL = page

const font = (w, f) => `@font-face{font-family:Gilroy;font-weight:${w};src:url(${rel('public/fonts/gilroy-' + f + '.woff2')}) format('woff2')}`
const css = `
${font(400, 'regular')}${font(500, 'medium')}${font(600, 'semibold')}${font(700, 'bold')}
@page{size:1920px 1080px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#F1F7F6;--ink:#0B1D26;--dim:#46585F;--teal:#0F6E78;--mint:#5BD1C2;--night:#07161D;--line:#D5E4E2}
html,body{background:var(--bg)}
body{font-family:Gilroy,system-ui,sans-serif;color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.slide{position:relative;width:1920px;height:1080px;padding:150px 120px 120px;overflow:hidden;page-break-after:always;break-after:page;background:var(--bg)}
.top{position:absolute;top:56px;left:120px;right:120px;display:flex;justify-content:space-between;align-items:center}
.lbl{font-size:20px;color:var(--dim);font-weight:500}
.bot{position:absolute;left:120px;right:120px;bottom:48px;display:flex;justify-content:space-between;font-size:18px;color:var(--dim);border-top:1px solid var(--line);padding-top:20px}
.logo{display:block;width:auto}
.h2{font-weight:500;font-size:80px;line-height:1.04;letter-spacing:-.03em}
.lead{font-size:30px;line-height:1.5;margin-top:32px;max-width:900px}
.dim{color:var(--dim)}
.mint{color:var(--mint)}
.tag{font-size:20px;font-weight:600;color:var(--teal)}
.foot-note{position:absolute;left:120px;right:120px;bottom:104px;font-size:19px;line-height:1.5;color:var(--dim)}

/* dark slides */
.dark{background:var(--night);color:#F1F7F6;padding:110px 120px}
.dark .bot{color:rgba(241,247,246,.6);border-color:rgba(255,255,255,.12)}
.dark .lead{color:rgba(241,247,246,.82)}
.halo{position:absolute;right:-160px;top:-120px;width:1100px;height:1100px;border-radius:50%;background:radial-gradient(circle,rgba(91,209,194,.28),rgba(61,139,242,.08) 45%,transparent 68%)}
.cover-body{position:relative;z-index:2;max-width:1000px}
.kicker{margin-top:96px;font-size:24px;color:var(--mint);font-weight:500}
.mega{font-weight:500;font-size:112px;line-height:1;letter-spacing:-.035em;margin-top:24px}
.cover-chat{position:absolute;right:120px;top:190px;width:640px;z-index:1;background:rgba(241,247,246,.06);border:1px solid rgba(255,255,255,.12);border-radius:36px;padding:34px;display:flex;flex-direction:column;gap:16px;box-shadow:0 60px 140px -30px rgba(91,209,194,.35)}
.msg{font-size:24px;line-height:1.4;padding:14px 22px;border-radius:24px;max-width:86%}
.msg.me{align-self:flex-end;background:rgba(241,247,246,.12);border-bottom-right-radius:8px}
.msg.them{align-self:flex-start;background:var(--teal);color:#fff;border-bottom-left-radius:8px}

/* cards */
.two{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:56px}
.card{background:#fff;border:1px solid var(--line);border-radius:36px;padding:44px 48px}
.card-h{display:block;font-size:40px;font-weight:600;line-height:1.15;margin-top:14px}
.card-p{font-size:23px;line-height:1.5;color:var(--dim);margin-top:26px}
.dash{list-style:none;display:grid;gap:20px;margin-top:28px}
.dash li{font-size:26px;line-height:1.35;padding-left:40px;position:relative}
.dash li::before{content:'';position:absolute;left:2px;top:15px;width:18px;height:3px;border-radius:2px;background:var(--mint)}
.dash b{font-weight:600}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:28px}
.stats b{display:block;font-size:76px;font-weight:600;color:var(--teal);letter-spacing:-.02em;line-height:1}
.stats span{display:block;font-size:21px;line-height:1.4;color:var(--dim);margin-top:12px}

/* architecture */
.arch{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:52px}
.face{background:#fff;border:1px solid var(--line);border-radius:32px;padding:32px 40px}
.face.ai{background:var(--night);color:#F1F7F6;border:0}
.face.ai .tag{color:var(--mint)}
.face b{display:block;font-size:38px;font-weight:600;margin-top:10px}
.face span{display:block;font-size:23px;color:var(--dim);margin-top:8px}
.face.ai span{color:rgba(241,247,246,.75)}
.core{grid-column:1/-1;background:var(--teal);color:#fff;border-radius:32px;padding:30px 40px}
.core .tag{color:var(--mint)}
.core-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:16px}
.core-grid span{font-size:23px;font-weight:500;background:rgba(255,255,255,.12);border-radius:16px;padding:14px 20px}
.mis{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;border:2px dashed #B7C7C5;border-radius:28px;padding:22px 40px}
.mis b{font-size:28px;font-weight:600}
.mis span{font-size:23px;color:var(--dim)}

/* scenario */
.prod{display:grid;grid-template-columns:560px 1fr;gap:72px;align-items:start}
.url{display:inline-block;font-size:20px;font-weight:600;color:var(--teal);background:rgba(91,209,194,.22);padding:10px 20px;border-radius:999px;margin-bottom:28px}
.who{font-size:27px;line-height:1.4;color:var(--dim);margin-top:22px}
.price{margin-top:40px;background:#fff;border-radius:32px;padding:36px 40px;border:1px solid var(--line)}
.price-main{font-size:68px;font-weight:600;letter-spacing:-.02em;color:var(--teal);white-space:nowrap}
.price-sub{display:inline-block;margin-top:18px;font-size:24px;font-weight:600;background:var(--bg);padding:12px 22px;border-radius:999px}
.price-cum{margin-top:22px;font-size:23px;color:var(--dim)}
.price-cum b{color:var(--ink);font-weight:600;white-space:nowrap}
.list-title{font-size:24px;font-weight:600;color:var(--teal);margin-bottom:12px}
.gets{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:0 36px}
.gets li{display:flex;gap:16px;align-items:flex-start;padding:14px 0;border-bottom:1px solid var(--line)}
.gets li>div{flex:1}
.gets i{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:rgba(91,209,194,.28);color:var(--teal)}
.gets i svg{width:21px;height:21px}
.gets b{display:block;font-size:24px;font-weight:600;line-height:1.2}
.gets span{display:block;font-size:19px;line-height:1.38;color:var(--dim);margin-top:4px}
.gets em{flex:none;font-style:normal;font-size:18px;font-weight:600;color:var(--teal);padding-top:4px;white-space:nowrap}
.gets li.ai{grid-column:1/-1;background:var(--night);border-radius:22px;padding:18px 26px;margin-top:14px;border:0;color:#F1F7F6}
.gets li.ai+li.ai{margin-top:10px}
.gets li.ai i{background:rgba(91,209,194,.2);color:var(--mint)}
.gets li.ai span{color:rgba(241,247,246,.75)}
.gets li.ai em{color:var(--mint)}

/* three numbers */
.tri{display:grid;grid-template-columns:repeat(3,1fr);gap:26px;margin-top:56px}
.tri-card{background:#fff;border:1px solid var(--line);border-radius:36px;padding:42px 44px}
.tri-card.hot{background:var(--night);color:#F1F7F6;border:0;box-shadow:0 50px 90px -40px rgba(7,22,29,.6)}
.tri-card.hot .tag{color:var(--mint)}
.tri-name{display:block;font-size:44px;font-weight:600;margin-top:10px}
.tri-sum{font-size:64px;font-weight:600;color:var(--teal);letter-spacing:-.02em;margin-top:26px;white-space:nowrap}
.tri-card.hot .tri-sum{color:var(--mint)}
.tri-line{font-size:23px;line-height:1.45;color:var(--dim);margin-top:8px}
.tri-card.hot .tri-line{color:rgba(241,247,246,.75)}
.tri-line span{display:block}
.tri-line b{display:block;font-size:28px;font-weight:600;color:var(--ink);margin-top:4px}
.tri-card.hot .tri-line b{color:#F1F7F6}
.tri-card hr{border:0;border-top:1px solid var(--line);margin:26px 0 18px}
.tri-card.hot hr{border-color:rgba(255,255,255,.15)}

/* MIS */
.mis-grid{display:grid;grid-template-columns:1fr 1fr 460px;gap:24px;margin-top:44px;align-items:stretch}
.mis-grid .card{padding:36px 40px}
.mis-grid .dash li{font-size:23px}
.mis-grid .card-p{font-size:21px}
.mis-grid{grid-template-columns:repeat(3,1fr)}
.mis-cost{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:24px}
.mis-cost div{background:var(--night);color:#F1F7F6;border-radius:28px;padding:24px 40px;display:grid;grid-template-columns:auto 1fr;column-gap:28px;align-items:baseline}
.mis-cost p{font-size:24px;color:rgba(241,247,246,.75)}
.mis-cost b{font-size:44px;font-weight:600;color:var(--mint);text-align:right;white-space:nowrap}
.mis-cost span{grid-column:1/-1;font-size:21px;color:rgba(241,247,246,.82);margin-top:6px}
.range{background:var(--night);color:#F1F7F6;border-radius:36px;padding:40px 40px}
.range p{font-size:23px;color:rgba(241,247,246,.75)}
.range b{display:block;font-size:52px;font-weight:600;color:var(--mint);margin-top:14px;line-height:1.1}
.range span{display:block;font-size:22px;line-height:1.5;margin-top:22px;color:rgba(241,247,246,.82)}

/* ready vs build */
.rb{display:grid;grid-template-columns:1fr 1fr;gap:64px;margin-top:44px}
.hl{list-style:none;display:grid;gap:10px}
.hl li{display:flex;gap:20px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:22px;padding:13px 22px}
.hl i{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:rgba(91,209,194,.28);color:var(--teal)}
.hl i svg{width:22px;height:22px}
.hl.own i{background:var(--night);color:var(--mint)}
.hl b{display:block;font-size:24px;font-weight:600}
.hl span{display:block;font-size:19px;line-height:1.38;color:var(--dim);margin-top:2px}
.team{display:flex;flex-wrap:wrap;gap:10px}
.team span{font-size:21px;font-weight:500;background:#fff;border:1px solid var(--line);border-radius:999px;padding:10px 20px}

/* risks */
.risks{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:52px}
.risks div{background:#fff;border:1px solid var(--line);border-radius:32px;padding:34px 38px;min-height:300px}
.rn{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--mint);font-size:24px;font-weight:600;color:var(--night)}
.risks b{display:block;font-size:32px;font-weight:600;line-height:1.15;margin-top:26px}
.risks p{font-size:23px;line-height:1.45;color:var(--dim);margin-top:14px}

/* monthly */
.mt{width:100%;border-collapse:collapse;margin-top:48px}
.mt th{font-size:30px;font-weight:600;text-align:right;padding:0 0 18px;color:var(--teal)}
.mt td{padding:22px 0;border-top:1px solid var(--line);font-size:28px;text-align:right;white-space:nowrap}
.mt td:first-child{text-align:left;white-space:normal;width:40%}
.mt td b{display:block;font-size:28px;font-weight:600}
.mt td span{display:block;font-size:20px;color:var(--dim);margin-top:4px}
.mt tr.sum td{background:var(--night);color:var(--mint);font-weight:600;font-size:32px;padding:26px 28px}
.mt tr.sum td:first-child{color:#F1F7F6;border-radius:24px 0 0 24px}
.mt tr.sum td:last-child{border-radius:0 24px 24px 0}

/* timeline */
.miles{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:44px}
.miles div{background:#fff;border:1px solid var(--line);border-radius:28px;padding:26px 34px}
.miles b{display:block;font-size:48px;font-weight:600;color:var(--teal)}
.miles span{display:block;font-size:24px;color:var(--dim);margin-top:6px}
.gantt{display:grid;gap:12px;margin-top:40px}
.g-months,.g-row{display:grid;grid-template-columns:340px 1fr;align-items:center}
.g-months{font-size:18px;color:var(--dim);padding-bottom:6px}
.g-row>span{font-size:24px;font-weight:500}
.g-track{position:relative;height:44px}
.g-track i{position:absolute;top:6px;bottom:6px;border-radius:999px;background:linear-gradient(90deg,var(--mint),var(--teal))}

/* contacts */
.contacts{display:grid;grid-template-columns:repeat(3,auto);gap:70px;margin-top:64px;justify-content:start}
.contacts span{display:block;font-size:20px;color:rgba(241,247,246,.6)}
.contacts b{display:block;font-size:34px;font-weight:500;margin-top:10px}
`

const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Clinic Assistant — предварительная оценка</title><style>${css}</style></head><body>${slides.join('\n').replaceAll('@TOTAL@', TOTAL)}</body></html>`
fs.writeFileSync(path.join(OUT, 'clinic-assistant-kp.html'), html)

const browser = await chromium.launch()
const pg = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
await pg.goto('file://' + path.join(OUT, 'clinic-assistant-kp.html'), { waitUntil: 'load' })
await pg.evaluate(async () => { await document.fonts.ready })
// Content must stay clear of the footer line and of the foot-note (dark slides bleed their artwork on purpose).
const overflow = await pg.evaluate(() =>
  [...document.querySelectorAll('.slide')]
    .map((s, i) => {
      if (s.classList.contains('dark')) return null
      const limit = s.querySelector('.bot').getBoundingClientRect().top - 8
      const note = s.querySelector('.foot-note')
      const stop = note ? note.getBoundingClientRect().top - 8 : limit
      const low = [...s.querySelectorAll('h2, li, p, tr, .card, .mis-cost div, .tri-card, .range, .risks div, .g-row, .price, .mis, .core')]
        .filter((el) => !el.closest('.bot') && !el.classList.contains('foot-note'))
        .some((el) => el.getBoundingClientRect().bottom > stop)
      return low ? i + 1 : null
    })
    .filter(Boolean),
)
console.log('slides', slides.length, 'overflow', overflow)
for (const s of scenarios) console.log(s.title, s.h, 'h', s.h * RATE, '₽ · cum', s.cum, 'h', s.cum * RATE, '₽ · monthly', s.monthA, '–', s.monthB)
await pg.pdf({ path: path.join(OUT, 'Clinic-Assistant-KP.pdf'), width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true })
if (process.argv[2]) {
  fs.mkdirSync(process.argv[2], { recursive: true })
  const all = await pg.$$('.slide')
  for (let i = 0; i < all.length; i++) await all[i].screenshot({ path: path.join(process.argv[2], `ca${String(i + 1).padStart(2, '0')}.png`) })
}
await browser.close()
