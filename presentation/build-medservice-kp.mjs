// Commercial proposal for Медсервис Плюс: renders presentation/medservice-kp.html and Medservice-KP.pdf (1920×1080 pages).
// Usage: node presentation/build-medservice-kp.mjs <preview-dir>
// Written for the client's management: plain words, large type, what they get rather than how it is built.
// Prices are computed from the hour estimates below: edit RATE / KZT / hours and rebuild.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const R = '/Users/thesimakov/Documents/GitHub/smkv'
const OUT = path.join(R, 'presentation')
const rel = (p) => path.relative(OUT, path.join(R, p))

const RATE = 2000 // ₽ per hour
const KZT = 5.53 // ₸ per 1 ₽, National Bank of Kazakhstan, 09.12.2026
const DATE = '9 декабря 2026'

const NB = ' '
const fmt = (n) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, NB)
const rub = (h) => `${fmt(h * RATE)}${NB}₽`
const kzt = (h) => `${fmt(h * RATE * KZT)}${NB}₸`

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

// ---------------- products ----------------
// modules: [what the client gets, in plain words, hours, is a smart helper]
const products = [
  {
    name: 'medservice.kz', title: 'Корпоративный сайт',
    who: 'Для клиентов, партнёров и будущих сотрудников',
    weeks: '6 недель',
    modules: [
      ['Все страницы в новом стиле', 'Аптекам, поставщикам, услуги, о компании, новости — как на готовой главной', 20],
      ['Удобно с телефона и компьютера', 'Сайт сам подстраивается под любой экран и открывается быстро', 50],
      ['Новости и разделы меняете сами', 'Простая панель: добавить новость или филиал — как написать письмо', 26],
      ['Три языка', 'Русский, казахский и английский', 8],
      ['Заявки не теряются', 'Каждая заявка с сайта сразу приходит менеджеру', 8],
      ['Старые ссылки работают', 'Переносим материалы, сайт по-прежнему находится в поиске', 10],
      ['Проверяем всё до запуска', 'На разных телефонах и компьютерах', 8],
      ['Помощник для новостей', 'Готовит черновик новости и перевод — вам остаётся проверить', 20, true],
    ],
    helper: 'Помощник для новостей',
  },
  {
    name: 'partner.medservice.kz', title: 'Портал партнёров',
    who: 'Для аптек и аптечных сетей, которые работают с вами',
    weeks: '8 недель',
    modules: [
      ['Изучаем, как всё работает сейчас', 'И что неудобно партнёрам сегодня', 16],
      ['Новый понятный кабинет', 'В том же стиле, что и основной сайт', 30],
      ['Свой вход для каждой аптеки', 'У каждого — свои права и только свои данные', 30],
      ['Всё в одном месте', 'Заявки, документы и сертификаты на препараты', 48],
      ['Акции для партнёров', 'Условия, участие и результаты — наглядно', 40],
      ['Напоминания', 'На почту и в Telegram: новая акция, готов документ', 16],
      ['Данные обновляются сами', 'Заказы и остатки приходят из вашей учётной системы', 40],
      ['Проверка и запуск', 'Тестируем вместе с вашими менеджерами', 20],
      ['Помощник партнёра', 'Отвечает на вопросы об акциях и заказах в любое время', 60, true],
    ],
    helper: 'Помощник партнёра',
  },
  {
    name: 'Школа MSP', title: 'Онлайн-школа',
    who: 'Для фармацевтов, врачей и ваших сотрудников',
    weeks: '8 недель',
    modules: [
      ['Красивая и простая школа', 'Каталог курсов и удобный просмотр видео', 28],
      ['Личный кабинет ученика', 'Мои курсы, прогресс и история обучения', 36],
      ['Курсы', 'Видеоуроки, материалы и тесты', 50],
      ['Вебинары', 'Расписание, запись, напоминание, трансляция и запись в кабинете', 32],
      ['Именные сертификаты', 'С QR-кодом: подлинность проверяется за секунду', 12],
      ['Кабинет для авторов', 'Создать курс и видеть, кто его прошёл', 24],
      ['Проверка и запуск', 'На первом курсе вместе с вами', 15],
      ['Помощник ученика', 'Отвечает на вопросы по курсу и делает конспект вебинара', 48, true],
    ],
    helper: 'Помощник ученика',
  },
  {
    name: 'production.medservice.kz', title: 'Сайт производства',
    who: 'Для компаний, которые заказывают у вас производство',
    weeks: '5 недель',
    modules: [
      ['Новый облик производства', 'В едином стиле с Медсервис Плюс', 24],
      ['Наглядно о возможностях', 'Участки, формы выпуска, контроль качества', 40],
      ['Документы меняете сами', 'Сертификаты GMP, документы и новости — через простую панель', 24],
      ['Заявка онлайн', 'Заказчик описывает задачу и прикладывает файлы', 12],
      ['Три языка и запуск', 'Русский, казахский и английский', 18],
      ['Помощник заказчика', 'Помогает заполнить заявку и готовит ответ менеджеру', 32, true],
    ],
    helper: 'Помощник заказчика',
  },
  {
    name: 'Аптеки MSP', title: 'Интернет-аптека',
    who: 'Для покупателей ваших аптек',
    weeks: '14 недель',
    modules: [
      ['Удобная витрина', 'Каталог, карточка лекарства, корзина', 64],
      ['Быстрый поиск', 'По названию или действующему веществу, с аналогами', 80],
      ['Наличие в аптеках рядом', 'Видно на карте, можно забронировать и забрать', 52],
      ['Оплата, доставка, кабинет', 'Kaspi и банковская карта, доставка безрецептурных, история заказов', 96],
      ['Цены и остатки сами', 'Обновляются из учётной системы аптек', 64],
      ['Всё по закону РК', 'Рецептурные — только бронирование', 48],
      ['Выдерживает наплыв', 'Проверяем под большой нагрузкой перед запуском', 32],
      ['Консультант аптеки', 'Подскажет, где есть лекарство и чем его заменить', 64, true],
      ['Приём жалоб на побочные реакции', 'Круглосуточно, с передачей специалисту', 36, true],
    ],
    helper: 'Консультант и приём жалоб',
  },
]

const helpers = [
  ['Консультант аптеки', 'Подсказывает, в какой аптеке есть лекарство, и предлагает аналоги. Лечение не назначает.', 'Интернет-аптека'],
  ['Помощник партнёра', 'Отвечает про акции, заказы и документы — даже ночью и в выходные.', 'Портал партнёров'],
  ['Помощник ученика', 'Объясняет материал курса и делает краткий конспект вебинара.', 'Онлайн-школа'],
  ['Приём жалоб', 'Принимает сообщения о побочных реакциях и передаёт специалисту.', 'Интернет-аптека'],
  ['Помощник для новостей', 'Пишет черновик новости и переводит на казахский и английский.', 'Корпоративный сайт'],
  ['Помощник заказчика', 'Помогает правильно заполнить заявку на производство.', 'Сайт производства'],
]

const hours = (p) => p.modules.reduce((s, m) => s + m[2], 0)
const total = products.reduce((s, p) => s + hours(p), 0)

// ---------------- slides ----------------
const slides = []
let page = 0
const TOTAL = 14
const frame = (label) => {
  page++
  return `<header class="top">${logoLight(24)}<span class="lbl">${label}</span></header>
  <footer class="bot"><span>Предложение для «Медсервис Плюс»</span><span>${page} из ${TOTAL}</span></footer>`
}

// 1. Cover
page++
slides.push(`<section class="slide dark cover">
  <div class="halo"></div>
  <div class="cover-shot"><img src="img/ms-hero.webp" alt=""></div>
  <div class="cover-body">
    ${logoDark(44)}
    <p class="kicker">Предложение для «Медсервис Плюс»</p>
    <h1 class="mega">Пять сайтов.<br>Один узнаваемый<br><span class="mint">стиль.</span></h1>
    <p class="lead">Новый облик компании в интернете и умные помощники, которые отвечают клиентам днём и ночью.</p>
  </div>
  <footer class="bot"><span>Александр Симаков, студия SIMAKOOV</span><span>${DATE}</span></footer>
</section>`)

// 2. Before / after
slides.push(`<section class="slide">
  ${frame('Что изменится')}
  <h2 class="h2">Что изменится для вас</h2>
  <div class="ba">
    <div class="ba-card ba-now">
      <p class="ba-tag">Сейчас</p>
      <ul>
        <li>У каждого сайта своё оформление</li>
        <li>Менеджеры отвечают на одни и те же вопросы</li>
        <li>Документы и остатки переносят вручную</li>
        <li>Вечером и в выходные клиенту никто не ответит</li>
      </ul>
    </div>
    <div class="ba-arrow">→</div>
    <div class="ba-card ba-next">
      <p class="ba-tag">После</p>
      <ul>
        <li>Все сайты в одном стиле — компанию узнают сразу</li>
        <li>Частые вопросы закрывают умные помощники</li>
        <li>Заказы, цены и остатки обновляются сами</li>
        <li>Клиент получает ответ в любое время суток</li>
      </ul>
    </div>
  </div>
</section>`)

// 3. Done
slides.push(`<section class="slide">
  ${frame('Первый шаг')}
  <div class="done">
    <div>
      <h2 class="h2">Первый шаг<br>уже сделан</h2>
      <p class="lead dim">Главная страница нового сайта готова. Её можно открыть и посмотреть прямо сейчас — до подписания договора.</p>
      <p class="note-card"><b>Это черновой вариант.</b> Внешний вид не финальный: после подписания договора мы вместе доработаем и изменим его под ваши пожелания.</p>
      <p class="link-pill">simakoov.ru/medservice</p>
    </div>
    <div class="done-shots">
      <div class="shot big"><img src="img/ms-hero.webp" alt=""></div>
      <div class="shot"><img src="img/ms-dirs.webp" alt=""></div>
      <div class="shot"><img src="img/ms-news.webp" alt=""></div>
    </div>
  </div>
</section>`)

// 4. Family of products
slides.push(`<section class="slide">
  ${frame('Пять сайтов')}
  <h2 class="h2">Пять сайтов — одна семья</h2>
  <p class="lead dim" style="max-width:1100px;margin-top:20px">Каждый решает свою задачу, но выглядят и работают они как единое целое.</p>
  <div class="family">
    ${products.map((p, i) => `<div class="fam"><span class="fam-n">${i + 1}</span><b>${p.title}</b><span class="fam-url">${p.name}</span><p>${p.who}</p></div>`).join('')}
  </div>
</section>`)

// 5–9. Products
for (const p of products) {
  const h = hours(p)
  slides.push(`<section class="slide">
  ${frame(p.title)}
  <div class="prod">
    <div class="prod-left">
      <span class="url">${p.name}</span>
      <h2 class="h2">${p.title}</h2>
      <p class="who">${p.who}</p>
      <div class="price">
        <div class="price-main">${rub(h)}</div>
        <div class="price-kzt">${kzt(h)}</div>
        <div class="price-time">Готово за ${p.weeks}</div>
      </div>
      <p class="helper-chip">${spark}<span>Умный помощник уже в цене:<br><b>${p.helper}</b></span></p>
    </div>
    <div class="prod-right">
      <p class="list-title">Что вы получите</p>
      <ul class="gets">${p.modules
        .map((m) => `<li class="${m[3] ? 'ai' : ''}"><i>${m[3] ? spark : check}</i><div><b>${m[0]}</b><span>${m[1]}</span></div></li>`)
        .join('')}</ul>
    </div>
  </div>
</section>`)
}

// 10. Smart helpers (the wow slide)
slides.push(`<section class="slide">
  ${frame('Умные помощники')}
  <div class="helpers">
    <div>
      <h2 class="h2">Помощники, которые<br>не уходят домой</h2>
      <p class="lead dim">Отвечают клиентам и партнёрам круглосуточно. Сложные вопросы передают вашим специалистам.</p>
      <div class="chat">
        <p class="chat-cap">Так это выглядит на сайте аптеки</p>
        <div class="msg me">Есть ли Ибупрофен в аптеке рядом? Я на Абая.</div>
        <div class="msg them">Да, в аптеке на Абая, 12 он есть. Забронировать до вечера?</div>
        <div class="msg me">Да, пожалуйста</div>
        <div class="msg them">Готово! Номер брони 4821. Аптека открыта до 22:00.</div>
      </div>
    </div>
    <ul class="hl">
      ${helpers.map((x) => `<li><i>${spark}</i><div><p class="hl-head"><b>${x[0]}</b><em>${x[2]}</em></p><span>${x[1]}</span></div></li>`).join('')}
    </ul>
  </div>
</section>`)

// 11. Price
slides.push(`<section class="slide">
  ${frame('Стоимость')}
  <h2 class="h2">Сколько это стоит</h2>
  <div class="cost">
    <div class="cost-list">
      ${products.map((p) => `<div class="cost-row"><div><b>${p.title}</b><span>${p.weeks} · помощник включён</span></div><div class="cost-sum"><b>${rub(hours(p))}</b><span>${kzt(hours(p))}</span></div></div>`).join('')}
    </div>
    <div class="cost-total">
      <p>Всё вместе</p>
      <b>${rub(total)}</b>
      <span>${kzt(total)}</span>
      <hr>
      <p class="small">Можно заказать любой сайт отдельно. Платите по частям — за каждый сайт.</p>
    </div>
  </div>
  <p class="foot-note">Расчёт: ${fmt(RATE)}${NB}₽ за час работы. Тенге по курсу Нацбанка РК на ${DATE}: 1${NB}₽ = ${String(KZT).replace('.', ',')}${NB}₸.</p>
</section>`)

// 12. Timeline
const bars = [
  ['Корпоративный сайт', 0, 1.5], ['Сайт производства', 1, 2.25], ['Портал партнёров', 1.5, 3.5], ['Онлайн-школа', 2, 4], ['Интернет-аптека', 2.5, 6],
]
slides.push(`<section class="slide">
  ${frame('Сроки')}
  <h2 class="h2">Когда будет готово</h2>
  <div class="miles">
    <div><b>1,5 месяца</b><span>новый medservice.kz</span></div>
    <div><b>4 месяца</b><span>портал партнёров и школа</span></div>
    <div><b>6 месяцев</b><span>вся система вместе с аптекой</span></div>
  </div>
  <div class="gantt">
    <div class="g-months"><span></span>${[1, 2, 3, 4, 5, 6].map((m) => `<span>${m}-й месяц</span>`).join('')}</div>
    ${bars.map((b) => `<div class="g-row"><span>${b[0]}</span><div class="g-track"><i style="left:${(b[1] / 6) * 100}%;width:${((b[2] - b[1]) / 6) * 100}%"></i></div></div>`).join('')}
  </div>
</section>`)

// 13. Why us
slides.push(`<section class="slide">
  ${frame('Как мы работаем')}
  <h2 class="h2">С нами спокойно</h2>
  <div class="why">
    <div><b>Результат виден сразу</b><span>Главная страница уже готова — вы видите качество до договора.</span></div>
    <div><b>Показываем работу каждые две недели</b><span>Вы всегда знаете, что сделано, и можете поправить.</span></div>
    <div><b>Платите по частям</b><span>Половина перед началом сайта, половина — когда он вам понравился.</span></div>
    <div><b>Три месяца гарантии</b><span>После запуска бесплатно исправляем любые ошибки.</span></div>
  </div>
  <p class="foot-note">Отдельно оплачиваются: хостинг и домены, работа умных помощников по числу вопросов, тексты и видео для курсов, изменения в вашей учётной системе. Итоговая цена уточняется после изучения каждого сайта — не больше чем на 15${NB}%.</p>
</section>`)

// 14. Contacts
page++
slides.push(`<section class="slide dark contact">
  <div class="halo"></div>
  <div class="cover-body">
    ${logoDark(44)}
    <h2 class="mega" style="margin-top:110px">Начнём<br>с <span class="mint">medservice.kz</span></h2>
    <p class="lead">Через полтора месяца у компании будет новый сайт. Следующий шаг — короткая встреча, чтобы обсудить детали.</p>
    <div class="contacts">
      <div><span>Почта</span><b>thesimakov@gmail.com</b></div>
      <div><span>Telegram</span><b>t.me/simakoov</b></div>
      <div><span>Сайт</span><b>simakoov.ru</b></div>
    </div>
  </div>
  <footer class="bot"><span>Александр Симаков, студия SIMAKOOV</span><span>${page} из ${TOTAL}</span></footer>
</section>`)

if (page !== TOTAL) throw new Error(`page count ${page} != ${TOTAL}`)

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
.foot-note{position:absolute;left:120px;right:120px;bottom:104px;font-size:19px;line-height:1.5;color:var(--dim)}

/* dark slides */
.dark{background:var(--night);color:#F1F7F6;padding:110px 120px}
.dark .bot{color:rgba(241,247,246,.6);border-color:rgba(255,255,255,.12)}
.dark .lead{color:rgba(241,247,246,.82)}
.halo{position:absolute;right:-160px;top:-120px;width:1100px;height:1100px;border-radius:50%;background:radial-gradient(circle,rgba(91,209,194,.28),rgba(61,139,242,.08) 45%,transparent 68%)}
.cover-body{position:relative;z-index:2;max-width:1000px}
.kicker{margin-top:96px;font-size:24px;color:var(--mint);font-weight:500}
.mega{font-weight:500;font-size:112px;line-height:1;letter-spacing:-.035em;margin-top:24px}
.cover-shot{position:absolute;right:-220px;top:190px;width:1020px;border-radius:28px;overflow:hidden;transform:perspective(1800px) rotateY(-16deg) rotateX(5deg);box-shadow:0 60px 140px -30px rgba(91,209,194,.45);z-index:1}
.cover-shot img{display:block;width:100%}

/* before / after */
.ba{display:grid;grid-template-columns:1fr 90px 1fr;align-items:stretch;margin-top:64px}
.ba-card{border-radius:36px;padding:56px 56px 64px}
.ba-now{background:#fff;border:1px solid var(--line)}
.ba-next{background:var(--teal);color:#fff;box-shadow:0 40px 80px -40px rgba(15,110,120,.6)}
.ba-tag{font-size:28px;font-weight:600;margin-bottom:24px;opacity:.75}
.ba ul{list-style:none;display:grid;gap:34px}
.ba li{font-size:34px;line-height:1.3;padding-left:50px;position:relative}
.ba-now li{color:var(--dim)}
.ba-now li::before{content:'';position:absolute;left:4px;top:15px;width:18px;height:3px;border-radius:2px;background:#B7C7C5}
.ba-next li::before{content:'';position:absolute;left:0;top:6px;width:32px;height:32px;border-radius:50%;background:var(--mint) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4L18 8' fill='none' stroke='%2307161D' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/18px no-repeat}
.ba-arrow{display:grid;place-items:center;font-size:56px;color:var(--teal)}

/* done */
.done{display:grid;grid-template-columns:560px 1fr;gap:70px;align-items:center;height:100%}
.note-card{margin-top:32px;font-size:24px;line-height:1.45;color:var(--ink);background:rgba(91,209,194,.22);border-left:6px solid var(--teal);border-radius:20px;padding:22px 26px}
.note-card b{font-weight:600}
.link-pill{display:inline-block;margin-top:32px;font-size:28px;font-weight:600;color:#fff;background:var(--teal);padding:18px 32px;border-radius:999px}
.done-shots{display:grid;grid-template-columns:1.7fr 1fr;grid-template-rows:330px 330px;gap:20px}
.shot{border-radius:24px;overflow:hidden;background:#fff;box-shadow:0 30px 60px -30px rgba(11,29,38,.35)}
.shot.big{grid-row:1/3}
.shot.big img{object-position:left top}
.shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:left top}

/* family */
.family{display:grid;grid-template-columns:repeat(5,1fr);gap:22px;margin-top:64px}
.fam{background:#fff;border:1px solid var(--line);border-radius:32px;padding:36px 30px;min-height:420px;display:flex;flex-direction:column}
.fam-n{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:var(--mint);font-size:26px;font-weight:600;color:var(--night)}
.fam b{font-size:34px;font-weight:600;line-height:1.1;margin-top:36px}
.fam-url{font-size:18px;color:var(--teal);margin-top:12px;font-weight:500}
.fam p{font-size:22px;line-height:1.45;color:var(--dim);margin-top:auto;padding-top:24px}

/* product */
.prod{display:grid;grid-template-columns:560px 1fr;gap:80px;align-items:start}
.url{display:inline-block;font-size:20px;font-weight:600;color:var(--teal);background:rgba(91,209,194,.22);padding:10px 20px;border-radius:999px;margin-bottom:28px}
.who{font-size:28px;line-height:1.4;color:var(--dim);margin-top:22px}
.price{margin-top:44px;background:#fff;border-radius:32px;padding:36px 40px;border:1px solid var(--line)}
.price-main{font-size:68px;font-weight:600;letter-spacing:-.02em;color:var(--teal);white-space:nowrap}
.price-kzt{font-size:28px;color:var(--dim);margin-top:6px}
.price-time{display:inline-block;margin-top:24px;font-size:24px;font-weight:600;background:var(--bg);padding:12px 22px;border-radius:999px}
.helper-chip{display:flex;align-items:center;gap:18px;margin-top:28px;font-size:22px;line-height:1.35;color:var(--dim)}
.helper-chip svg{flex:none;width:56px;height:56px;padding:14px;border-radius:50%;background:var(--night);color:var(--mint)}
.helper-chip b{color:var(--ink);font-weight:600}
.list-title{font-size:24px;font-weight:600;color:var(--teal);margin-bottom:12px}
.gets{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:0 40px}
.gets li{display:flex;gap:18px;align-items:flex-start;padding:18px 0;border-bottom:1px solid var(--line)}
.gets i{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:rgba(91,209,194,.28);color:var(--teal)}
.gets i svg{width:22px;height:22px}
.gets b{display:block;font-size:26px;font-weight:600;line-height:1.2}
.gets span{display:block;font-size:20px;line-height:1.4;color:var(--dim);margin-top:4px}
.gets li.ai{grid-column:1/-1;background:var(--night);border-radius:22px;padding:20px 26px;margin-top:14px;border:0;color:#F1F7F6}
.gets li.ai+li.ai{margin-top:10px}
.gets li.ai i{background:rgba(91,209,194,.2);color:var(--mint)}
.gets li.ai span{color:rgba(241,247,246,.75)}

/* helpers */
.helpers{display:grid;grid-template-columns:1fr 1fr;gap:90px;align-items:start}
.chat{margin-top:40px;background:#fff;border-radius:32px;padding:30px 32px;border:1px solid var(--line);box-shadow:0 40px 80px -40px rgba(11,29,38,.35);display:flex;flex-direction:column;gap:14px;max-width:760px}
.chat-cap{font-size:18px;color:var(--dim);margin-bottom:4px}
.msg{font-size:24px;line-height:1.4;padding:14px 22px;border-radius:24px;max-width:82%}
.msg.me{align-self:flex-end;background:var(--bg);border-bottom-right-radius:8px}
.msg.them{align-self:flex-start;background:var(--teal);color:#fff;border-bottom-left-radius:8px}
.hl{list-style:none;display:grid;gap:12px}
.hl-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.hl li{display:flex;gap:22px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:24px;padding:16px 24px}
.hl i{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--night);color:var(--mint)}
.hl i svg{width:24px;height:24px}
.hl b{display:block;font-size:26px;font-weight:600}
.hl span{display:block;font-size:20px;line-height:1.4;color:var(--dim);margin-top:4px}
.hl em{font-style:normal;font-size:16px;font-weight:600;color:var(--teal);background:rgba(91,209,194,.22);padding:4px 12px;border-radius:999px}

/* cost */
.cost{display:grid;grid-template-columns:1fr 600px;gap:48px;margin-top:48px;align-items:start}
.cost-row{display:flex;justify-content:space-between;align-items:center;padding:22px 0;border-bottom:1px solid var(--line)}
.cost-row b{display:block;font-size:30px;font-weight:600}
.cost-row span{display:block;font-size:20px;color:var(--dim);margin-top:6px}
.cost-sum{text-align:right}
.cost-sum b{color:var(--teal);white-space:nowrap}
.cost-total{background:var(--night);color:#F1F7F6;border-radius:36px;padding:48px 48px;box-shadow:0 50px 90px -40px rgba(7,22,29,.6)}
.cost-total p{font-size:26px;color:rgba(241,247,246,.75)}
.cost-total b{display:block;font-size:76px;font-weight:600;color:var(--mint);margin-top:14px;white-space:nowrap;letter-spacing:-.02em}
.cost-total span{display:block;font-size:32px;margin-top:8px}
.cost-total hr{border:0;border-top:1px solid rgba(255,255,255,.15);margin:32px 0}
.cost-total .small{font-size:22px;line-height:1.5}

/* timeline */
.miles{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:44px}
.miles div{background:#fff;border:1px solid var(--line);border-radius:28px;padding:28px 34px}
.miles b{display:block;font-size:48px;font-weight:600;color:var(--teal)}
.miles span{display:block;font-size:24px;color:var(--dim);margin-top:6px}
.gantt{display:grid;gap:14px;margin-top:44px}
.g-months,.g-row{display:grid;grid-template-columns:340px 1fr;align-items:center}
.g-months{grid-template-columns:340px repeat(6,1fr);font-size:18px;color:var(--dim);padding-bottom:8px}
.g-row>span{font-size:24px;font-weight:500}
.g-track{position:relative;height:46px;background:repeating-linear-gradient(90deg,var(--line) 0 1px,transparent 1px calc(100%/6))}
.g-track i{position:absolute;top:6px;bottom:6px;border-radius:999px;background:linear-gradient(90deg,var(--mint),var(--teal))}

/* why */
.why{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:48px}
.why div{background:#fff;border:1px solid var(--line);border-radius:32px;padding:36px 42px;position:relative;padding-left:110px}
.why div::before{content:'';position:absolute;left:40px;top:38px;width:44px;height:44px;border-radius:50%;background:var(--mint) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4L18 8' fill='none' stroke='%2307161D' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/26px no-repeat}
.why b{display:block;font-size:32px;font-weight:600;line-height:1.2}
.why span{display:block;font-size:24px;line-height:1.45;color:var(--dim);margin-top:10px}

/* contacts */
.contacts{display:grid;grid-template-columns:repeat(3,auto);gap:70px;margin-top:64px;justify-content:start}
.contacts span{display:block;font-size:20px;color:rgba(241,247,246,.6)}
.contacts b{display:block;font-size:34px;font-weight:500;margin-top:10px}
`

const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Предложение для «Медсервис Плюс»</title><style>${css}</style></head><body>${slides.join('\n')}</body></html>`
fs.writeFileSync(path.join(OUT, 'medservice-kp.html'), html)

const browser = await chromium.launch()
const pg = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
await pg.goto('file://' + path.join(OUT, 'medservice-kp.html'), { waitUntil: 'load' })
await pg.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r })))) })
const broken = await pg.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')))
// Content must stay clear of the footer line (cover and contact bleed their artwork on purpose).
const overflow = await pg.evaluate(() =>
  [...document.querySelectorAll('.slide')]
    .map((s, i) => {
      if (s.classList.contains('dark')) return null
      const limit = s.querySelector('.bot').getBoundingClientRect().top - 8
      const low = [...s.querySelectorAll('h2, li, p, .fam, .price, .cost-total, .g-row, .why div, .shot')]
        .filter((el) => !el.closest('.bot') && !el.classList.contains('foot-note'))
        .some((el) => el.getBoundingClientRect().bottom > limit)
      const note = s.querySelector('.foot-note')
      const clash = note && [...s.querySelectorAll('.why div, .cost-row, .cost-total')].some((el) => el.getBoundingClientRect().bottom > note.getBoundingClientRect().top - 8)
      return low || clash ? i + 1 : null
    })
    .filter(Boolean),
)
console.log('slides', slides.length, 'broken', broken, 'overflow', overflow, 'total hours', total, 'rub', total * RATE, 'kzt', Math.round(total * RATE * KZT))
await pg.pdf({ path: path.join(OUT, 'Medservice-KP.pdf'), width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true })
if (process.argv[2]) {
  fs.mkdirSync(process.argv[2], { recursive: true })
  const all = await pg.$$('.slide')
  for (let i = 0; i < all.length; i++) await all[i].screenshot({ path: path.join(process.argv[2], `kp${String(i + 1).padStart(2, '0')}.png`) })
}
await browser.close()
