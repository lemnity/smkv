// Commercial proposal for Медсервис Плюс: renders presentation/medservice-kp.html and Medservice-KP.pdf (1920×1080 pages).
// Usage: node presentation/build-medservice-kp.mjs <preview-dir>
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

const fmt = (n) => Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ')
const rub = (h) => `${fmt(h * RATE)} ₽`
const kzt = (h) => `${fmt(h * RATE * KZT)} ₸`

// Logo artwork (SIMAKOOV with ∞) straight from the site source.
const art = fs.readFileSync(path.join(R, 'src/components/logoArtwork.ts'), 'utf8')
const letters = [...art.matchAll(/^\s+'(M[^']+)',$/gm)].map((m) => m[1])
const inf = art.match(/LOGO_INFINITY =\s*'([^']+)'/)[1]
const logo = (h, text = '#f4f1ec') =>
  `<svg class="logo" style="height:${h}px" viewBox="0 0 400 55" xmlns="http://www.w3.org/2000/svg">${letters
    .map((d) => `<path d="${d}" fill="${text}"/>`)
    .join('')}<path d="${inf}" fill="#c4ee18"/></svg>`

// ---------------- products: modules with hour estimates ----------------
const products = [
  {
    key: 'site', name: 'medservice.kz', title: 'Корпоративный сайт',
    goal: 'Внедрение утверждённого концепта главной и внутренних разделов на CMS, три языка.',
    weeks: '6 недель',
    modules: [
      ['Дизайн внутренних страниц', 'Аптекам и ЛПУ, Поставщикам, Услуги, О компании, Контакты, Новости, Эксклюзивы', 20],
      ['Вёрстка и фронтенд', 'Главная по концепту, мегаменю, карта филиалов, адаптив, анимации', 50],
      ['CMS и бэкенд', 'Новости, эксклюзивы, филиалы, меню и формы без программиста', 26],
      ['Мультиязычность', 'Русский, казахский, английский', 8],
      ['Интеграции', 'Формы в CRM и почту, Яндекс.Метрика и GA4', 8],
      ['SEO и перенос', 'Перенос контента, редиректы, метатеги, карта сайта', 10],
      ['Тестирование и запуск', 'Браузеры и устройства, доступность, скорость', 8],
      ['ИИ: контент-агент', 'Черновики новостей и переводы RU → KZ / EN в CMS', 20, true],
    ],
    ai: 'Контент-агент',
  },
  {
    key: 'partner', name: 'partner.medservice.kz', title: 'Портал партнёров',
    goal: 'Доработка портала для аптек, сетей и специалистов отрасли: единый кабинет, акции, документы.',
    weeks: '8 недель',
    modules: [
      ['Аудит и UX-проектирование', 'Разбор текущего портала, сценарии ролей, прототип', 16],
      ['Дизайн кабинета', 'В едином стиле с новым medservice.kz', 30],
      ['Регистрация и роли', 'Верификация организации, роли: аптека, сеть, специалист, менеджер MSP', 30],
      ['Личный кабинет', 'Профиль организации, заявки, документы и сертификаты на препараты', 48],
      ['Маркетинговые акции', 'Участие в акциях, условия, отчётность по выполнению', 40],
      ['Уведомления', 'E-mail и Telegram: новые акции, статусы заявок, документы', 16],
      ['Интеграция с B2B и учётной системой', 'API к b2b.medservice.kz и SAP HANA: заказы, статусы, остатки', 40],
      ['Тестирование и запуск', '', 20],
      ['ИИ: ассистент партнёра', 'Условия и акции, статусы заявок, поиск документов', 60, true],
    ],
    ai: 'ИИ-ассистент партнёра',
  },
  {
    key: 'school', name: 'Школа MSP', title: 'Платформа обучения',
    goal: 'Обучающая платформа с личным кабинетом, курсами, вебинарами и сертификатами.',
    weeks: '8 недель',
    modules: [
      ['UX и дизайн', 'Каталог курсов, страница курса, плеер, кабинет, вебинары', 28],
      ['Личный кабинет слушателя', 'Регистрация, мои курсы, прогресс, история, сертификаты', 36],
      ['Курсы', 'Модули, видеоуроки, материалы, тесты с проходным баллом', 50],
      ['Вебинары', 'Расписание, регистрация, напоминания, трансляция через Zoom или YouTube, записи в кабинете', 32],
      ['Сертификаты', 'PDF с уникальным номером и QR-проверкой подлинности', 12],
      ['Кабинет автора и администратора', 'Создание курсов, модерация, отчёты по слушателям', 24],
      ['Тестирование и запуск', '', 15],
      ['ИИ: ассистент Школы', 'Ответы по материалам курса, конспекты и расшифровки вебинаров', 48, true],
    ],
    ai: 'ИИ-ассистент Школы',
  },
  {
    key: 'prod', name: 'production.medservice.kz', title: 'Сайт производства',
    goal: 'Обновлённый сайт производственной площадки и вход для заказчиков контрактного производства.',
    weeks: '5 недель',
    modules: [
      ['Дизайн', '5–6 шаблонов в стиле экосистемы MSP', 24],
      ['Фронтенд', 'Адаптивная вёрстка, участки и лекарственные формы, контроль качества', 40],
      ['CMS', 'Производственные участки, сертификаты GMP, новости, документы', 24],
      ['Заявка на контрактное производство', 'Бриф с загрузкой файлов, отправка в CRM', 12],
      ['Языки, SEO, запуск', 'RU / KZ / EN, метатеги, перенос, тестирование', 18],
      ['ИИ: агент контрактного производства', 'Уточняет бриф, проверяет полноту заявки, готовит ответ менеджеру', 32, true],
    ],
    ai: 'Агент контрактного производства',
  },
  {
    key: 'pharmacy', name: 'Аптеки MSP', title: 'Интернет-аптека',
    goal: 'Онлайн-витрина аптек MSP: поиск, наличие, бронирование и доставка по требованиям законодательства РК.',
    weeks: '14 недель',
    modules: [
      ['UX и дизайн', 'Каталог, карточка товара, корзина, оформление, кабинет', 64],
      ['Каталог и поиск', 'Поиск по названию и МНН, фильтры, аналоги, карточки с инструкцией', 80],
      ['Наличие и бронирование', 'Остатки по аптекам на карте, бронирование и самовывоз; рецептурные — только бронирование', 52],
      ['Корзина, оплата, доставка, кабинет', 'Онлайн-оплата (Kaspi, эквайринг банка), доставка безрецептурных; заказы, избранное, повтор', 96],
      ['Интеграция с учётной системой', 'Цены, остатки и заказы из учётной системы аптек', 64],
      ['Администрирование и требования РК', 'Заказы, акции, баннеры; ограничения для рецептурных, оферта', 48],
      ['Тестирование и нагрузка', 'Сценарии заказа, нагрузочное тестирование, запуск', 32],
      ['ИИ: консультант аптеки', 'Поиск по МНН, аналоги, наличие; работает и на medservice.kz', 64, true],
      ['ИИ: агент фармаконадзора', 'Приём сообщений о нежелательных реакциях круглосуточно', 36, true],
    ],
    ai: 'ИИ-консультант и агент фармаконадзора',
  },
]

// [name, what it does, product it is built into, hours inside that product]
const agents = [
  ['ИИ-консультант аптеки', 'Находит препарат по названию или МНН, подсказывает аналоги из каталога, наличие и способы получения. Медицинских рекомендаций не даёт, при вопросах о лечении направляет к врачу или фармацевту.', 'Интернет-аптека', 64],
  ['ИИ-ассистент партнёра', 'Отвечает по условиям работы и акциям, показывает статусы заявок, находит документы и сертификаты.', 'Портал партнёров', 60],
  ['ИИ-ассистент Школы', 'Отвечает на вопросы по материалам курса, делает конспекты и расшифровки вебинаров, помогает автору готовить тесты.', 'Школа MSP', 48],
  ['Агент фармаконадзора', 'Принимает сообщения о нежелательных реакциях круглосуточно и раскладывает их в структурированную карточку. Решение принимает специалист MSP.', 'Интернет-аптека', 36],
  ['Контент-агент', 'Готовит черновики новостей и переводы RU → KZ / EN. Публикует только редактор.', 'Корпоративный сайт', 20],
  ['Агент контрактного производства', 'Уточняет бриф заказчика, проверяет полноту заявки и готовит черновик ответа менеджеру.', 'Сайт производства', 32],
]

const hours = (p) => p.modules.reduce((s, m) => s + m[2], 0)
const total = products.reduce((s, p) => s + hours(p), 0)

// ---------------- slides ----------------
const slides = []
let page = 0
const TOTAL = 14
const chrome = (label) => {
  page++
  return `<header class="top">${logo(22)}<span class="lbl">${String(page).padStart(2, '0')} / ${label}</span></header>
  <footer class="bot"><span>КП для «Медсервис Плюс» · ${DATE}</span><span>${String(page).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}</span></footer>`
}

// 1. Cover
page++
slides.push(`<section class="slide cover">
  <div class="glow"></div>
  <div class="cover-shot"><img src="img/ms-hero.webp" alt=""></div>
  <div class="cover-body">
    ${logo(46)}
    <p class="eyebrow" style="margin-top:110px">Коммерческое предложение</p>
    <h1 class="mega" style="font-size:118px">Цифровая экосистема<br><span class="lime">Медсервис Плюс</span></h1>
    <p class="lead" style="max-width:860px">Корпоративный сайт, портал партнёров, Школа MSP, сайт производства и интернет-аптека — в одном дизайне, с ИИ-агентами.</p>
  </div>
  <footer class="bot"><span>Александр Симаков · SIMAKOOV</span><span>${DATE}</span></footer>
</section>`)

// 2. Task
slides.push(`<section class="slide">
  ${chrome('Задача')}
  <div class="split">
    <div>
      <h2 class="h2">Пять продуктов,<br>одна система</h2>
      <p class="lead">Сейчас у MSP несколько сайтов в разном оформлении. Предлагаем собрать их в экосистему: единый дизайн, общие данные и ИИ-агенты, которые снимают рутину с менеджеров.</p>
    </div>
    <div class="why2">
      <div><b>Единый дизайн</b><span>Все продукты на одной дизайн-системе, которую мы уже заложили в концепте главной.</span></div>
      <div><b>Общие данные</b><span>Каталог, филиалы, документы и заказы из учётной системы, без двойного ввода.</span></div>
      <div><b>Кабинеты для каждой роли</b><span>Аптека, поставщик, слушатель Школы, покупатель, заказчик производства.</span></div>
      <div><b>ИИ там, где он экономит время</b><span>Консультации, документы, конспекты и заявки — с проверкой человеком там, где это важно.</span></div>
    </div>
  </div>
</section>`)

// 3. Done
slides.push(`<section class="slide">
  ${chrome('Что уже сделано')}
  <div class="head"><h2 class="h2">Концепт главной готов</h2><p class="muted">Структура разделов как на medservice.kz, современный дизайн, интерактивная карта сети, мегаменю, лента новостей.<br><span class="lime">simakoov.ru/medservice</span></p></div>
  <div class="shots3">
    <div class="shot"><img src="img/ms-hero.webp" alt=""></div>
    <div class="shot"><img src="img/ms-dirs.webp" alt=""></div>
    <div class="shot"><img src="img/ms-news.webp" alt=""></div>
  </div>
</section>`)

// 4. Ecosystem map
slides.push(`<section class="slide">
  ${chrome('Экосистема')}
  <div class="head"><h2 class="h2">Как устроена экосистема</h2><p class="muted">Каждый продукт решает свою задачу, а данные и вход общие.</p></div>
  <div class="eco">
    ${products.map((p) => `<div class="eco-node"><span class="num">${p.name}</span><b>${p.title}</b><span class="eco-ai">${p.ai}</span></div>`).join('')}
  </div>
  <div class="eco-base">
    <div><b>Единый вход</b><span>Один аккаунт для портала, Школы и аптеки</span></div>
    <div><b>Учётная система</b><span>SAP HANA и учёт аптек: каталог, остатки, заказы</span></div>
    <div><b>CRM</b><span>Все заявки и формы в одном месте</span></div>
    <div><b>Слой ИИ-агентов</b><span>6 агентов на общей базе знаний MSP</span></div>
  </div>
</section>`)

// 5–9. Product slides
for (const p of products) {
  const h = hours(p)
  slides.push(`<section class="slide">
  ${chrome(p.title)}
  <div class="prod">
    <div class="prod-left">
      <span class="pill">${p.name}</span>
      <h2 class="h2" style="margin-top:34px">${p.title}</h2>
      <p class="lead" style="font-size:24px">${p.goal}</p>
      <div class="meta">
        <div><span>Срок</span><b>${p.weeks}</b></div>
        <div><span>Трудоёмкость</span><b>${fmt(h)} ч</b></div>
        <div><span>Стоимость с ИИ</span><b class="lime">${rub(h)}</b><i>${kzt(h)}</i></div>
      </div>
      <p class="ai-chip"><span>ИИ</span>${p.ai}</p>
    </div>
    <table class="mods">
      <thead><tr><th>Что будет сделано</th><th>Часы</th></tr></thead>
      <tbody>${p.modules.map((m) => `<tr${m[3] ? ' class="ai-row"' : ''}><td><b>${m[0]}</b>${m[1] ? `<span>${m[1]}</span>` : ''}</td><td>${m[2]}</td></tr>`).join('')}</tbody>
    </table>
  </div>
</section>`)
}

// 10. AI agents
slides.push(`<section class="slide">
  ${chrome('ИИ-агенты')}
  <div class="head"><h2 class="h2">Шесть ИИ-агентов</h2><p class="muted">Работают на базе знаний MSP: каталог, документы, курсы, условия. В чувствительных задачах решение остаётся за специалистом.<br><span class="lime">Каждый агент уже входит в стоимость своего продукта.</span></p></div>
  <div class="agents">
    ${agents.map((a) => `<div class="agent"><span class="num">ИИ-агент</span><h3>${a[0]}</h3><p>${a[1]}</p><b>Входит в «${a[2]}» · ${a[3]} ч</b></div>`).join('')}
  </div>
</section>`)

// 11. Estimate table
const rows = products.map((p) => [`${p.title}<span>${p.name} · включая: ${p.ai}</span>`, p.weeks, hours(p)])
slides.push(`<section class="slide">
  ${chrome('Смета')}
  <div class="head"><h2 class="h2">Стоимость разработки</h2><p class="muted">Ставка ${fmt(RATE)} ₽ в час. Пересчёт в тенге по курсу Нацбанка РК на ${DATE}: 1 ₽ = ${String(KZT).replace('.', ',')} ₸.</p></div>
  <table class="est">
    <thead><tr><th>Продукт</th><th>Срок</th><th>Часы</th><th>Рубли</th><th>Тенге</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${fmt(r[2])}</td><td>${rub(r[2])}</td><td>${kzt(r[2])}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Итого вся экосистема</td><td>≈ 6 месяцев</td><td>${fmt(total)}</td><td class="lime">${rub(total)}</td><td>${kzt(total)}</td></tr></tfoot>
  </table>
</section>`)

// 12. Roadmap (months 1–7)
const bars = [
  ['medservice.kz', 0, 1.5], ['production.medservice.kz', 1, 2.25], ['partner.medservice.kz', 1.5, 3.5], ['Школа MSP', 2, 4], ['Интернет-аптека', 2.5, 6],
]
slides.push(`<section class="slide">
  ${chrome('Сроки')}
  <div class="head"><h2 class="h2">Дорожная карта</h2><p class="muted">Продукты идут параллельно, поэтому вся экосистема укладывается примерно в 6 месяцев. ИИ-агент запускается вместе со своим продуктом. Каждый продукт запускается отдельно, как только готов.</p></div>
  <div class="gantt">
    <div class="g-months"><span></span>${[1, 2, 3, 4, 5, 6].map((m) => `<span>Месяц ${m}</span>`).join('')}</div>
    ${bars.map((b) => `<div class="g-row"><span>${b[0]}</span><div class="g-track"><i style="left:${(b[1] / 6) * 100}%;width:${((b[2] - b[1]) / 6) * 100}%"></i></div></div>`).join('')}
  </div>
</section>`)

// 13. Terms
slides.push(`<section class="slide">
  ${chrome('Условия')}
  <div class="split">
    <div>
      <h2 class="h2">Как работаем</h2>
      <ul class="terms">
        <li><b>Поэтапно.</b> Договор и оплата по каждому продукту отдельно: 50 % перед стартом, 50 % после приёмки.</li>
        <li><b>Прозрачно.</b> Демонстрация каждые две недели, доступ к тестовой версии с первого месяца.</li>
        <li><b>С гарантией.</b> 3 месяца бесплатно исправляем ошибки после запуска.</li>
        <li><b>Точная смета</b> фиксируется после аналитики каждого продукта, отклонение не больше ±15 %.</li>
      </ul>
    </div>
    <div>
      <h2 class="h2" style="font-size:56px">Не входит в стоимость</h2>
      <ul class="terms terms--muted">
        <li>Хостинг, домены и лицензии сторонних сервисов.</li>
        <li>Оплата ИИ-моделей по объёму запросов: считаем после пилота.</li>
        <li>Подготовка текстов, фото и видео для курсов.</li>
        <li>Доработки учётной системы на стороне MSP.</li>
        <li>Поддержка после гарантии: пакетом часов по той же ставке.</li>
      </ul>
    </div>
  </div>
</section>`)

// 14. Contacts
page++
slides.push(`<section class="slide contact">
  <div class="glow"></div>
  <div class="cover-body">
    ${logo(46)}
    <h2 class="mega" style="margin-top:90px;font-size:124px">Начнём<br>с <span class="lime">medservice.kz</span></h2>
    <p class="lead" style="max-width:900px">Концепт главной готов, следующий шаг — аналитика внутренних страниц и старт разработки.</p>
    <div class="contacts">
      <div><span>Почта</span><b>thesimakov@gmail.com</b></div>
      <div><span>Telegram</span><b>t.me/simakoov</b></div>
      <div><span>Сайт</span><b>simakoov.ru</b></div>
    </div>
  </div>
  <footer class="bot"><span>Александр Симаков · SIMAKOOV</span><span>${String(page).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}</span></footer>
</section>`)

if (page !== TOTAL) throw new Error(`page count ${page} != ${TOTAL}`)

const font = (w, f) => `@font-face{font-family:Gilroy;font-weight:${w};src:url(${rel('public/fonts/gilroy-' + f + '.woff2')}) format('woff2')}`
const css = `
${font(400, 'regular')}${font(500, 'medium')}${font(600, 'semibold')}${font(700, 'bold')}
@page{size:1920px 1080px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#030303}
body{font-family:Gilroy,system-ui,sans-serif;color:#f4f1ec;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.slide{position:relative;width:1920px;height:1080px;padding:150px 120px 120px;overflow:hidden;page-break-after:always;break-after:page;background:#030303}
.top{position:absolute;top:56px;left:120px;right:120px;display:flex;justify-content:space-between;align-items:center}
.lbl,.bot{font-size:14px;letter-spacing:.22em;text-transform:uppercase;color:#8b8b87}
.bot{position:absolute;left:120px;right:120px;bottom:52px;display:flex;justify-content:space-between;border-top:1px solid rgba(255,255,255,.09);padding-top:22px}
.lime{color:#c4ee18}
.muted{color:#8b8b87;font-size:22px;line-height:1.5;max-width:640px}
.eyebrow{font-size:15px;letter-spacing:.26em;text-transform:uppercase;color:#c4ee18;font-weight:500}
.mega{font-weight:400;font-size:150px;line-height:.95;letter-spacing:-.045em;margin-top:28px}
.h2{font-weight:400;font-size:84px;line-height:1;letter-spacing:-.04em}
.lead{font-size:28px;line-height:1.5;color:rgba(244,241,236,.78);margin-top:36px}
.head{display:flex;justify-content:space-between;align-items:flex-end;gap:60px;margin-bottom:52px}
.num{font-size:15px;letter-spacing:.16em;color:#c4ee18;text-transform:uppercase}
.pill{display:inline-block;background:#c4ee18;color:#030303;font-weight:600;font-size:16px;letter-spacing:.08em;padding:10px 20px;border-radius:999px}
.logo{display:block;width:auto}
.cover,.contact{padding:110px 120px}
.cover-body{position:relative;z-index:2;max-width:1120px}
.glow{position:absolute;right:120px;top:120px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,rgba(196,238,24,.16),transparent 65%);z-index:0}
.cover-shot{position:absolute;right:-180px;top:180px;width:980px;border-radius:18px;overflow:hidden;border:1px solid rgba(255,255,255,.14);transform:perspective(1600px) rotateY(-14deg) rotateX(4deg);box-shadow:0 60px 140px -40px rgba(196,238,24,.3);z-index:1;opacity:.92}
.cover-shot img{display:block;width:100%}
.split{display:grid;grid-template-columns:1fr 1fr;gap:100px;align-items:start;height:100%}
.why2{display:grid;grid-template-columns:1fr 1fr;gap:40px 40px;margin-top:20px}
.why2 div{border-top:2px solid #c4ee18;padding-top:22px}
.why2 b{display:block;font-size:28px;font-weight:600}
.why2 span{display:block;margin-top:12px;font-size:19px;line-height:1.5;color:#8b8b87}
.shots3{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:24px;align-items:start}
.shot{border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.12);background:#0d0d0d;aspect-ratio:16/10}
.shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.eco{display:grid;grid-template-columns:repeat(5,1fr);gap:20px}
.eco-node{background:#0d0d0d;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:30px 26px;min-height:250px;display:flex;flex-direction:column;gap:16px}
.eco-node b{font-size:30px;font-weight:500;line-height:1.15}
.eco-ai{margin-top:auto;font-size:17px;line-height:1.4;color:#8b8b87;padding-top:16px;border-top:1px solid rgba(255,255,255,.09)}
.eco-ai::before{content:'ИИ  ';color:#c4ee18;font-weight:600;letter-spacing:.1em}
.eco-base{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:20px;padding:30px;border-radius:12px;background:linear-gradient(90deg,rgba(196,238,24,.12),rgba(196,238,24,.03));border:1px solid rgba(196,238,24,.25)}
.eco-base b{display:block;font-size:24px;font-weight:600}
.eco-base span{display:block;margin-top:8px;font-size:17px;line-height:1.45;color:rgba(244,241,236,.7)}
.prod{display:grid;grid-template-columns:.78fr 1.22fr;gap:80px;align-items:start}
.meta{display:grid;grid-template-columns:repeat(3,auto);justify-content:start;gap:48px;margin-top:48px;padding-top:30px;border-top:1px solid rgba(255,255,255,.09)}
.meta span{display:block;font-size:14px;letter-spacing:.2em;text-transform:uppercase;color:#8b8b87}
.meta b{display:block;font-size:34px;font-weight:500;margin-top:12px;white-space:nowrap}
.meta i{display:block;font-style:normal;font-size:19px;color:#8b8b87;margin-top:6px;white-space:nowrap}
.ai-chip{display:inline-flex;align-items:center;gap:14px;margin-top:40px;font-size:20px;padding:14px 22px 14px 14px;border-radius:999px;background:#0d0d0d;border:1px solid rgba(196,238,24,.35)}
.ai-chip span{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#c4ee18;color:#030303;font-weight:700;font-size:15px}
.mods{width:100%;border-collapse:collapse}
.mods th{text-align:left;font-size:14px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:#8b8b87;padding:0 0 16px}
.mods th:last-child,.mods td:last-child{text-align:right;white-space:nowrap}
.mods td{padding:12px 0;border-top:1px solid rgba(255,255,255,.09);vertical-align:top;font-size:24px}
.mods td b{display:block;font-size:22px;font-weight:500}
.mods td span{display:block;margin-top:5px;font-size:17px;line-height:1.4;color:#8b8b87;max-width:760px}
.mods td:last-child{color:#c4ee18;font-size:24px;padding-left:30px}
.mods tr.ai-row td b{color:#c4ee18}
.agents{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.agent{background:#0d0d0d;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:30px;min-height:300px;display:flex;flex-direction:column}
.agent h3{font-size:30px;font-weight:500;margin-top:14px;line-height:1.15}
.agent p{font-size:18px;line-height:1.5;color:#8b8b87;margin-top:14px}
.agent b{margin-top:auto;padding-top:18px;font-size:18px;font-weight:500;color:rgba(244,241,236,.85)}
.est{width:100%;border-collapse:collapse;font-size:26px}
.est th{text-align:left;font-size:14px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:#8b8b87;padding:0 0 18px}
.est th:nth-child(n+3),.est td:nth-child(n+3){text-align:right}
.est td{padding:15px 0;border-top:1px solid rgba(255,255,255,.09);vertical-align:top;white-space:nowrap}
.est td:first-child{white-space:normal}
.est td span{display:block;font-size:17px;color:#8b8b87;margin-top:4px}
.est td:nth-child(2){color:rgba(244,241,236,.75);font-size:22px}
.est tfoot td{border-top:2px solid #c4ee18;font-size:32px;font-weight:600;padding-top:22px}
.gantt{display:grid;gap:18px;margin-top:10px}
.g-months,.g-row{display:grid;grid-template-columns:360px 1fr;align-items:center}
.g-months{grid-template-columns:360px repeat(6,1fr);font-size:14px;letter-spacing:.2em;text-transform:uppercase;color:#8b8b87;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.09)}
.g-row>span{font-size:26px}
.g-track{position:relative;height:56px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 1px,transparent 1px calc(100%/6));border-radius:8px}
.g-track i{position:absolute;top:8px;bottom:8px;border-radius:999px;background:linear-gradient(90deg,#c4ee18,#8fbf0a)}
.terms{list-style:none;margin-top:40px;display:grid;gap:22px}
.terms li{font-size:24px;line-height:1.45;color:rgba(244,241,236,.8);padding-left:28px;position:relative}
.terms li::before{content:'';position:absolute;left:0;top:14px;width:12px;height:2px;background:#c4ee18}
.terms b{color:#f4f1ec;font-weight:600}
.terms--muted li{color:#8b8b87;font-size:22px}
.contacts{display:grid;grid-template-columns:repeat(3,auto);gap:70px;margin-top:70px;justify-content:start}
.contacts span{display:block;font-size:15px;letter-spacing:.24em;text-transform:uppercase;color:#8b8b87}
.contacts b{display:block;font-size:34px;font-weight:500;margin-top:14px}
`

const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>КП — цифровая экосистема Медсервис Плюс</title><style>${css}</style></head><body>${slides.join('\n')}</body></html>`
fs.writeFileSync(path.join(OUT, 'medservice-kp.html'), html)

const browser = await chromium.launch()
const pg = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
await pg.goto('file://' + path.join(OUT, 'medservice-kp.html'), { waitUntil: 'load' })
await pg.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r })))) })
const broken = await pg.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')))
const overflow = await pg.evaluate(() => [...document.querySelectorAll('.slide')].filter((s) => !s.classList.contains("cover")).map((s, i) => [i + 1, s.scrollHeight > s.clientHeight + 2 || s.scrollWidth > s.clientWidth + 2]).filter((x) => x[1]).map((x) => x[0]))
console.log('slides', slides.length, 'broken', broken, 'overflow', overflow, 'total hours', total, 'rub', total * RATE, 'kzt', Math.round(total * RATE * KZT))
await pg.pdf({ path: path.join(OUT, 'Medservice-KP.pdf'), width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true })
if (process.argv[2]) {
  fs.mkdirSync(process.argv[2], { recursive: true })
  for (let i = 0; i < slides.length; i++) {
    await pg.evaluate((i) => window.scrollTo(0, i * 1080), i)
    await pg.screenshot({ path: path.join(process.argv[2], `kp${String(i + 1).padStart(2, '0')}.png`) })
  }
}
await browser.close()
