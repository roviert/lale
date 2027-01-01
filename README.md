# Lale — платформа для изучения турецкого языка

Многостраничная платформа для изучения турецкого с личными аккаунтами, серверным сохранением
прогресса и очков XP, подпиской **2 месяца бесплатно, затем 79 000 сум (UZS) в месяц** (Payme / Click,
без автосписаний) и публичным лендингом-одноэкранником.

Гостевой лендинг `/` показывает только hero («Турецкий, который остаётся в голове») с кнопками
«Начать 2 месяца бесплатно» и «Тарифы»: прокрутка вниз заблокирована, пока гость не начнёт
регистрацию. Пользователь с активной сессией при заходе на `/` сразу перенаправляется в обучение
(`/app`).

Учебные разделы кабинета `/app/*` с боковым меню:
- **Тренажёр карточек** — 84 слова с переводом и примерами, 7 тематических колод (включая «Животные»
  и «Местоимения»), интервальное повторение (SRS), дневная цель и серия дней;
- **Слова (колоды)** — `/app/words`: тематические колоды, просмотр слов с озвучкой и переход к тренировке;
- **Словарь Топ-5000** — 5000 частотных слов (поиск без диакритики, категории, уровни
  Топ-50/100/300/1000/3000/5000, отметки «Выучено» и «Повторить»; у первых 500 слов есть
  примеры и записанные MP3, остальные озвучиваются синтезом речи в браузере);
- **Грамматика** — `/app/grammar` и подстраницы `/app/grammar/verbs`, `/app/grammar/nouns`,
  `/app/grammar/pronouns` (времена глаголов, склонения существительных и местоимений — таблицы на турецком),
  отметка «Тема изучена · +25 XP»;
- **Азбука** — 29 турецких букв с русскими подсказками, примерами и озвучкой;
- **Подписка** — `/app/billing`: статус пробного периода, оплата Payme/Click, история платежей;
- **Профиль** — `/app/profile`: имя, смена пароля, уровень/XP, сброс учебных отметок, выход.

Готовая статическая озвучка для азбуки, карточек, грамматики и первых 500 слов словаря
(`public/audio/tr`, 1634 MP3); слова словаря с id 501+ озвучиваются Web Speech API. Заставка при входе на весь сайт (3 секунды, 3D-тюльпаны, прогресс внизу, без кнопки
«Пропустить»; показывается и в кабинете), светлая/тёмная тема, адаптив 360–1440+ без
горизонтального скролла, `prefers-reduced-motion`, SEO (метаданные, Open Graph, JSON-LD,
`robots.txt`, `sitemap.xml`, manifest, иконки). Кабинет закрыт от индексации (`robots: noindex`
и `Disallow: /app/`). API обратной связи `/api/contact` сохранён, но форма с лендинга убрана.

Стек: **Next.js 16.5.3 (App Router, Turbopack)**, **React 19.3.1**, **TypeScript 6.0.3**
(strict, `noUncheckedIndexedAccess`), **Tailwind CSS 4.3.5**, **Vitest 5.1.2**,
**Playwright 1.66.1**. Шрифты Manrope и Unbounded подключены через `next/font/google`
(кириллица + латиница).

---

## Быстрый старт

Требования: Node.js **>= 22.13** (нужен встроенный модуль `node:sqlite` без флагов; проверено на 26.15.1), npm.

```bash
npm install
npm run dev          # http://localhost:3000 — лендинг, /register, /login, /pricing, /app
```

Локально и в Docker база данных **SQLite** (`node:sqlite`) работает из коробки без установки
СУУБД: файл `.data/lale.sqlite` и все таблицы создаются автоматически при первом запросе.

Production-сборка и запуск standalone-сервера:

```bash
npm run build
npm start            # http://localhost:3000 (порт задаётся переменной PORT)
```

`npm start` запускает `scripts/start-standalone.mjs`: копирует `public` и `.next/static`
в `.next/standalone`, разрешает `SQLITE_PATH` и `CONTACT_OUTBOX_DIR` в абсолютные пути от корня
проекта (cwd standalone-сервера — `.next/standalone`) и стартует `server.js`. При `E2E_RESET_DB=1`
перед стартом удаляет файл тестовой SQLite-БД и старый файл outbox.

### Скрипты

| Команда | Что делает |
| --- | --- |
| `npm run dev` | dev-сервер Next.js |
| `npm run build` | production-сборка (`output: "standalone"`) |
| `npm start` | запуск собранного standalone-сервера |
| `npm run lint` | ESLint 10 (flat config, `eslint-config-next`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | юнит-тесты Vitest (`tests/unit`) |
| `npm run test:e2e` | E2E Playwright (`tests/e2e`, Edge, 1440×900 и 360×740) |
| `npm run generate:assets` | перегенерировать `public/icon.svg`, PNG-иконки и `og.png` из `scripts/generate-assets.mjs` |
| `npm run generate:audio` | перегенерировать MP3-озвучку в `public/audio/tr` через Microsoft Edge TTS (`--only=alphabet\|cards\|vocab\|grammar`, `--force`, `--concurrency=3`, `--voice=tr-TR-AhmetNeural`) |
| `npm run build:words` | пересобрать `data/turkish-words.json` и `data/turkish-words.meta.json` из `data/turkish-words.source.psv` со сверкой по частотному списку Shiberu (`-- --source path/to/tr-frequency-2026.tsv` — локальный TSV) |
| `npm run check` | lint → typecheck → unit-тесты → build |

> На Windows в PowerShell запускайте `npm.cmd`, если политика выполнения блокирует `npm.ps1`.

---

## Переменные окружения

Скопируйте `.env.example` в `.env.local` (для разработки) или задайте переменные в панели
хостинга. Локально переменные не обязательны — SQLite и dev-режим работают без них.

| Переменная | Когда нужна | Назначение |
| --- | --- | --- |
| `DATABASE_URL` или `POSTGRES_URL` | **обязательно на Vercel / проде** | Строка подключения PostgreSQL (Neon, Vercel Postgres, Supabase). Таблицы создаются автоматически (`lib/db.ts`). |
| `SQLITE_PATH` | локально / VPS / Docker | Путь к файлу SQLite (по умолчанию `.data/lale.sqlite`, в Docker `/app/.data/lale.sqlite`). Используется, когда не задан Postgres URL. |
| `DATABASE_SSL` | опционально (Postgres) | `0`/`disable` — выключить SSL, `strict` — строгая проверка сертификата. По умолчанию SSL включён для внешних хостов. |
| `AUTH_COOKIE_SECURE` | опционально | `1` — принудительно ставить флаг `Secure` сессионной cookie (иначе ставится автоматически при HTTPS / `x-forwarded-proto: https`). |
| `PAYME_MERCHANT_ID`, `PAYME_SECRET_KEY` | для оплаты Payme | Мерчант ID и секретный ключ из кабинета Payme. Без них кнопка Payme показывает понятное сообщение `PAYME_NOT_CONFIGURED`. |
| `CLICK_MERCHANT_ID`, `CLICK_SERVICE_ID`, `CLICK_SECRET_KEY` | для оплаты Click | Параметры кассы Click. Без них кнопка Click показывает сообщение `CLICK_NOT_CONFIGURED`. |
| `PAYMENTS_TEST_MODE` | только dev / E2E | `1` включает тестовую кнопку активации подписки без списания денег (только если `PAYME_MERCHANT_ID` пуст). **Никогда не включайте в проде.** |
| `NEXT_PUBLIC_SITE_URL` | продакшен | Публичный URL (например `https://lale-turkish.vercel.app`). Используется в `metadataBase`, canonical, Open Graph, `robots.txt`, `sitemap.xml`. **Подставляется в статику при сборке** — задавайте до `npm run build`. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | опционально | E-mail для ссылки-фолбэка в форме, если доставка не настроена. Тоже вшивается при сборке. |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | вариант 1 доставки | Отправка письма через Resend API. Нужны все три. |
| `CONTACT_WEBHOOK_URL`, `CONTACT_WEBHOOK_SECRET` | вариант 2 | POST JSON на ваш webhook; секрет передаётся заголовком `X-Webhook-Secret`. |
| `CONTACT_OUTBOX_DIR` | вариант 3 | Каталог файлового outbox (по умолчанию `.data`). Работает на VPS/Docker/локально. |

---

## Аккаунты, XP, подписка и платежи

### Страницы

| URL | Назначение | Доступ |
| --- | --- | --- |
| `/` | Гостевой лендинг: только hero, блокировка прокрутки, CTA в `/register`; вошедшего перенаправляет в `/app` | все |
| `/pricing` | Тарифы: «2 месяца бесплатно, затем 79 000 сум в месяц» | все |
| `/register`, `/login` | Регистрация и вход (уже вошедших перенаправляют на `next` или `/app`) | гости |
| `/app` | Дашборд кабинета: уровень, XP, серия, дневная цель, статус доступа, быстрые переходы | авторизованные с активным доступом |
| `/app/words` | 7 тематических колод, список слов с озвучкой, запуск тренировки колоды | авторизованные с доступом |
| `/app/trainer` | Тренажёр с серверным сохранением прогресса (`?deck=<id>` — сразу открывает колоду) | авторизованные с доступом |
| `/app/vocab` | Словарь 5000 слов с серверными отметками (у первых 500 — примеры и MP3) | авторизованные с доступом |
| `/app/grammar`, `/app/grammar/{verbs,nouns,pronouns}` | Грамматика по страницам и отметка изученной темы (+25 XP) | авторизованные с доступом |
| `/app/alphabet` | Азбука из 29 букв с озвучкой | авторизованные с доступом |
| `/app/billing` | Статус подписки, оплата Payme/Click, история платежей (`allowExpired`) | авторизованные |
| `/app/profile` | Имя, смена пароля, уровень/XP, сброс отметок, выход (`allowExpired`) | авторизованные |

Если у пользователя закончился бесплатный период (60 дней с регистрации) и нет активной оплаты,
учебные страницы `/app/*` перенаправляют его на `/app/billing?expired=1`, где он может продлить
доступ — весь прогресс и XP сохраняются. Неавторизованных пользователей защита страниц перенаправляет
на `/login?next=<исходный путь>` (параметр `next` проверяется `sanitizeNextPath` от open-redirect).

### База данных (`lib/db.ts`)

- Двойной диалект: **PostgreSQL** (`pg` Pool, параметры `$1` автоматически переводятся в `?` для SQLite)
  при заданном `DATABASE_URL`/`POSTGRES_URL`, иначе **встроенный SQLite** (`node:sqlite` `DatabaseSync`).
- Схема (`users`, `sessions`, `user_progress`, `xp_events`, `subscriptions`, `payments`) создаётся
  идемпотентно (`CREATE TABLE IF NOT EXISTS`) при первом обращении и кэшируется на инстанс.
- На Vercel (`VERCEL=1`) без Postgres URL регистрация/прогресс возвращают `503 DATABASE_NOT_CONFIGURED`,
  а страницы входа показывают понятное уведомление — SQLite на serverless эфемерен.

### Аутентификация и безопасность

- Пароли хешируются `bcryptjs` (10 раундов). Сессия — httpOnly cookie `lale_session` (30 дней,
  `SameSite=Lax`, `Secure` на HTTPS), в БД хранится только SHA-256-хеш токена.
- Все мутирующие эндпоинты проверяют `Origin` против `Host`/`x-forwarded-host` (`guardSameOrigin`).
- Rate limit (in-memory): регистрация — 15 / 10 мин на IP, вход — 30 / 10 мин на IP и 10 / 10 мин на аккаунт,
  синхронизация прогресса — 600 / 10 мин на пользователя, checkout — 30 / 10 мин.
- При смене пароля остальные сессии пользователя завершаются. При сбросе прогресса уже заработанные
  XP **не отнимаются** (и повторно за те же события не начисляются благодаря `xp_events.dedupe_key`).
- При первом входе ранее сохранённый гостевой прогресс из `localStorage` (`lale.trainer.v1`,
  `lale.vocab.v1`) один раз сливается с серверным прогрессом аккаунта (флаг
  `lale.accountImport.<userId>` в `localStorage`).
- В кабинете `localStorage` для прогресса **не используется** — источник истины сервер (`/api/progress`),
  изменения уходят дебаунсом (650 мс, грамматика 250 мс) и при скрытии вкладки (`keepalive`).

### Очки XP (`lib/xp.ts`, `lib/store.ts`)

Начисляются только на сервере при синхронизации прогресса (`POST /api/progress`), с защитой от
повторного начисления через таблицу `xp_events` (`UNIQUE(user_id, source, dedupe_key)`):

- оценка карточки: «Ещё раз» — 2 XP, «Трудно» — 4 XP, «Знаю» — 6 XP (учитывается прирост числа
  повторений каждой карточки, не больше 60 за синхронизацию, дневной лимит на повторения 1000 XP);
- новая выученная карточка (`repetitions >= 1` впервые) — +15 XP;
- отметка «Выучено» в словаре (любое из 5000 слов) — +10 XP (снятие отметки снимает статус, но не отнимает начисленный XP);
- изученная тема грамматики — +25 XP (один раз на тему);
- дневной бонус за вход/активность — +10 XP в день и +30 XP за достижение дневной цели.
- Уровень: порог начала уровня `L` — `50·(L−1)·L` XP (1 уровень — 0 XP, 2 — 100, 3 — 300, 4 — 600…),
  звания зависят от уровня (`getLevelInfo` / `getRankTitle`).

### Подписка и платежи (`lib/subscription.ts`, `lib/billing-store.ts`, `lib/payme.ts`, `lib/click.ts`)

- Бесплатный период: **60 дней (`TRIAL_DAYS`)** с момента регистрации, банковская карта не нужна.
- Стоимость после пробного периода: **79 000 сум (UZS)** за 30 дней (`MONTHLY_PRICE_TIYIN = 7 900 000`
  для Payme; ISO-4217 numeric UZS = `860`).
- Статус доступа (`getSubscriptionAccess`): `trialing` → `active` (оплаченная подписка) → `expired`.
  Оплата раньше конца пробного периода **не сжигает бесплатные дни**: оплаченные 30 дней прибавляются
  к большей из дат (`max(trialEndsAt, paidUntil)`). Автосписаний нет.
- Оплата: `POST /api/payments/checkout` `{ "provider": "payme" | "click" }` → `{ ok, url, paymentId }`
  (201) → клиент переходит на `url` через `window.location.assign` (совместимо с CSP `form-action 'self'`).
- Колбэки/уведомления провайдеров:
  - **Payme** JSON-RPC `POST /api/payments/payme` — проверка Basic Auth (`Paycom` / `PAYME_SECRET_KEY`
    или `PAYME_MERCHANT_ID` + `PAYME_SECRET_KEY`), методы `CheckPerformTransaction`, `CreateTransaction`,
    `PerformTransaction`, `CancelTransaction`, `CheckTransaction`; сумма сверяется в тийинах;
    в кабинете Payme укажите endpoint `https://ВАШ-ДОМЕН/api/payments/payme`.
  - **Click** `POST /api/payments/click` (form-urlencoded или JSON) — обрабатывает `action=0`
    (prepare) и `action=1` (complete), проверяет MD5-подпись с `CLICK_SECRET_KEY` и сумму в сумах;
    в кабинете Click укажите этот URL и для Prepare, и для Complete.
  - Успешная оплата помечает платёж `paid` (`completePayment`) и продлевает `subscriptions.expires_at`
    на 30 дней от текущего максимального срока.
  - Возврат пользователя после оплаты ведёт на `/app/billing?paid=1&order=<paymentId>`.
  - Тестовая активация без денег (`POST /api/payments/test-activate`) доступна только при
    `PAYMENTS_TEST_MODE=1` и пустом `PAYME_MERCHANT_ID`.

### API-эндпоинты аккаунтов и платформы

| Метод и путь | Назначение |
| --- | --- |
| `POST /api/auth/register` | `{ name, email, password, next? }` — создаёт пользователя, сессию и 60-дневный trial |
| `POST /api/auth/login` | `{ email, password, next? }` — вход, выдача cookie |
| `POST /api/auth/logout` | Завершает текущую сессию, очищает cookie |
| `GET /api/auth/me` | Текущий `{ user, access, paidUntil, levelInfo }` (`user: null` для гостя) |
| `POST /api/profile` | `{ action: "name", name }` или `{ action: "password", currentPassword, newPassword }` |
| `GET /api/progress` | Прогресс `{ trainer, vocab, grammar }`, `xp`, `levelInfo`, `access` |
| `POST /api/progress` | Слияние прогресса и серверное начисление XP (`removedVocabIds` удаляет отметки) |
| `DELETE /api/progress` | `{ scope: "trainer" \| "vocab" \| "all" }` — сброс отметок без потери XP |
| `POST /api/payments/checkout` | Создание счёта Payme/Click |
| `POST /api/payments/payme` | Webhook Payme (JSON-RPC) |
| `POST /api/payments/click` | Webhook Click (prepare/complete) |

---

## Форма обратной связи

На гостевом лендинге формы нет (там только hero); серверный эндпоинт и валидация сохранены.
Эндпоинт: `POST /api/contact` (`app/api/contact/route.ts`).

1. Валидация на клиенте и сервере (`lib/contact.ts`): имя 2–80, почта, тема из списка,
   сообщение 10–2000 символов, обязательное согласие.
2. Анти-спам: honeypot-поле `website` (боту отвечаем `200 ok`), проверка времени заполнения
   (не быстрее 1,2 с и не старше 24 ч), rate limit 5 сообщений / 10 минут на IP (in-memory).
3. Доставка (`lib/contact-delivery.ts`) по цепочке:
   - **Resend** — если заданы `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`;
   - **webhook** — если задан `CONTACT_WEBHOOK_URL`;
   - **локальный outbox** — `CONTACT_OUTBOX_DIR/contact-outbox.jsonl` (VPS, Docker, разработка);
   - на Vercel без Resend/webhook возвращается честная ошибка `503 DELIVERY_NOT_CONFIGURED`.

Коды ошибок API: `VALIDATION_ERROR` (422), `TOO_FAST` / `FORM_EXPIRED` (400),
`RATE_LIMITED` (429), `DELIVERY_NOT_CONFIGURED` (503), `DELIVERY_FAILED` (502),
`STORAGE_ERROR` (500), `PAYLOAD_TOO_LARGE` (413), `UNSUPPORTED_MEDIA_TYPE` (415).

> **Важно для Vercel:** файловая система serverless-функций эфемерна, поэтому outbox там
> не является доставкой. Для продакшена на Vercel настройте Resend (или webhook).
> Для VPS/Docker без внешних сервисов outbox сохраняется в volume и читается из
> `/app/.data/contact-outbox.jsonl`.

---

## Азбука и озвучка

### Турецкая азбука (`/app/alphabet`)

Раздел кабинета `/app/alphabet` (пункт «Азбука» в боковом меню).

- `data/alphabet.ts` — все **29 букв** в официальном порядке: `A B C Ç D E F G Ğ H I İ J
  K L M N O Ö P R S Ş T U Ü V Y Z` (Q, W, X отсутствуют). У каждой буквы: ASCII-`id` для
  путей и `data`-атрибутов (`c-cedilla`, `g-breve`, `i-dotless`, `i-dotted`, `o-umlaut`,
  `s-cedilla`, `u-umlaut`), `upper`/`lower`, турецкое название (`name`), текст для озвучки
  (`speak`), короткая русская подсказка звука (`soundRu`), тип (`vowel`/`consonant` —
  8 гласных и 21 согласная), объяснение для новичка (`description`) и пример с переводом
  (`exampleTr`/`exampleRu`). `ALPHABET_LETTERS`, `ALPHABET_BY_ID`, `ALPHABET_VOWELS`,
  `ALPHABET_CONSONANTS`, `ALPHABET_KIND_META`, `ALPHABET_TOTAL` и `ALPHABET_NOTES` — 4
  заметки об отличиях от кириллицы: нет Q/W/X; пары `İ/i` («и») и `I/ı` («ы»); `C` = дж,
  `Ç` = ч, `J` = ж, `Ş` = ш; `Ğ` почти не произносится; 8 гласных без редукции; `Ö`/`Ü` —
  огублённые передние гласные, а не «ё»/«ю».
- `app/app/alphabet/page.tsx` и `components/alphabet/AlphabetExplorer.tsx` — клиентский
  интерактив: сетка из 29 плиток
  (буква и звук по-русски), карточка выбранной буквы (большая буква, название, звук,
  описание, пример с переводом, «Буква N из 29», кнопки «назад/вперёд» по кругу) и две
  кнопки озвучки. На экранах до 1024px карточка буквы идёт сверху и при выборе плитки
  плавно возвращается в вид (`scrollIntoView`, без плавности при `prefers-reduced-motion`).

### Готовая озвучка

- `public/audio/tr/` — **1634 MP3-файла**: `alphabet/letters/*.mp3` и
  `alphabet/examples/*.mp3` (29×2), `cards/words/*.mp3` и `cards/examples/*.mp3` (84×2),
  `vocab/words/*.mp3` и `vocab/examples/*.mp3` (500×2), а также грамматика:
  `grammar/forms/*.mp3` (405 записей: формы глаголов, падежные формы, вопросы падежей)
  и `grammar/examples/*.mp3` (3 примера). Имена совпадают с `id` букв, карточек и слов.
  Файлы создаются заранее, лежат в репозитории и раздаются как статика:
  для прослушивания не нужны внешние запросы, сеть или установленные голоса.
- `lib/audio.ts` — функции путей: `vocabWordAudioSrc(id)`, `vocabExampleAudioSrc(id)`,
  `cardWordAudioSrc(cardId)`, `cardExampleAudioSrc(cardId)`, `alphabetLetterAudioSrc(letterId)`,
  `alphabetExampleAudioSrc(letterId)`, `grammarFormAudioSrc(formId)`,
  `grammarExampleAudioSrc(exampleId)`.
- `scripts/generate-audio.mjs` (`npm run generate:audio`) — пересборка озвучки через
  `node-edge-tts` (devDependency, онлайн-синтез Microsoft Edge TTS, голос
  **`tr-TR-EmelNeural`**, замедление: буквы и вопросы падежей −14%, слова и формы −10%, примеры −6%). Скрипт
  компилирует `data/cards.ts`, `data/alphabet.ts` и `data/grammar.ts` через TypeScript, читает
  `data/turkish-words.json`, пропускает уже готовые корректные MP3 (проверяет размер и
  MP3-заголовок), пишет во временный файл и переименовывает после успеха, повторяет запросы
  при 429/ошибках, в конце сверяет наличие всех ожидаемых файлов (1634 при текущих данных). Флаги: `--only=alphabet|cards|vocab|grammar`,
  `--force` (перезаписать), `--concurrency=1..8` (по умолчанию 3), `--voice=tr-TR-AhmetNeural`.
  Нужна сеть; при обрыве команду можно просто запустить снова — готовое будет пропущено.
- Воспроизведение: `components/audio/audio-context.ts` + `AudioProvider.tsx` (обёртка в
  `app/layout.tsx`) — одновременно звучит только одна запись, состояния
  `idle/loading/playing/error`, `toggle({ key, src, text })`, `stop()`. `SpeakButton.tsx` —
  круглая иконка или пилюля с `aria-label` («Озвучить: …» / «Остановить озвучку: …»),
  `data-audio-key` и `data-audio-state`; полоски эквалайзера анимируются CSS и отключаются
  при `prefers-reduced-motion`.
- Если MP3 не загрузился (404, ошибка сети, отказ `play()`), `AudioProvider` пробует
  запасной вариант — Web Speech API (`lib/speech.ts`: `pickTurkishVoice` выбирает голос
  `tr-TR`/`tr-*`, `getTurkishVoice` ждёт `voiceschanged` до 600 мс). Если турецкого голоса
  нет или синтез недоступен, внизу появляется уведомление `role="alert"`
  (`data-testid="audio-error"`) с кнопкой закрытия; кнопка озвучки остаётся активной для
  повторной попытки.
- Кнопки озвучки подключены к словам и примерам в демо-карточке Hero (`hero-word-audio`/
  `hero-example-audio`; файлы те же, что у карточки `greetings-merhaba`), в карточках
  словаря (`VocabCard.tsx`, `vocab-word-audio`/`vocab-example-audio`), к слову на лицевой
  и оборотной стороне и примеру в тренажёре (`TrainerSession.tsx`,
  `trainer-word-audio`/`trainer-example-audio`; клик по кнопке не переворачивает
  карточку, а при переходе к следующей карточке звук останавливается) и к буквам и
  примерам азбуки (`AlphabetExplorer.tsx`, `alphabet-letter-audio`/`alphabet-example-audio`)
  и к каждой форме, вопросу падежа и примеру в грамматике (`GrammarExplorer.tsx`,
  `grammar-form-audio`/`grammar-case-question-audio`/`grammar-example-audio`).
- CSP в `next.config.ts` разрешает локальные медиа (`media-src 'self'`); внешние TTS-запросы
  с клиента не выполняются.
- Переводы, описания букв и примеры азбуки, как и материалы словаря, не проверены
  носителем языка — перед публикацией желательна вычитка.

---

## Грамматика и заставка при входе

### Грамматика (`/app/grammar`)

Раздел кабинета: `/app/grammar` (обзор трёх тем) и страницы `/app/grammar/verbs`,
`/app/grammar/nouns`, `/app/grammar/pronouns`. Принцип: **внутри таблиц только турецкие формы,
названия и вопросы падежей**,
без русских переводов каждой формы; по-русски написаны только подписи, краткие правила
и перевод выбранного слова в шапке блока.

- `data/grammar.ts` — самодостаточный модуль без импортов (его напрямую загружает
  `scripts/generate-audio.mjs`), все формы заданы явными строками, без автоматического
  склеивания окончаний:
  - **Времена глаголов**: `di'li geçmiş` (прошедшее — «я сделал»), `şimdiki zaman`
    (настоящее — «я делаю сейчас»), `gelecek zaman` (будущее — «я буду делать») и
    `geniş zaman` (широкое — «я делаю обычно»). **10 глаголов** (`yapmak`, `gitmek`,
    `gelmek`, `almak`, `vermek`, `içmek`, `yemek`, `okumak`, `konuşmak`, `sevmek`) × 4 времени
    × 6 лиц (`ben`, `sen`, `o`, `biz`, `siz`, `onlar`) = **240 форм**, включая чередования
    `gitmek → gittim / gidiyorum`, `yemek → yedim / yiyorum`, `içmek → içtim`, `k → ğ` перед
    гласной (`yapacağım`, но `yapacaksın`).
  - Три примера `GRAMMAR_EXAMPLES` с переводом: `Dün ödevimi yaptım.`, `Şimdi çay yapıyorum.`,
    `Yarın pasta yapacağım.`.
  - **5 падежей** `GRAMMAR_CASES` с турецкими названиями и вопросами: `Yalın hâl`
    (`kim? ne?`), `Belirtme hâli` (`kimi? neyi?`), `Yönelme hâli` (`kime? neye?`),
    `Bulunma hâli` (`kimde? nerede?`), `Ayrılma hâli` (`kimden? nereden?`).
  - **12 существительных** × 5 падежей × ед. (`Tekil`) и мн. (`Çoğul`) число = **120 форм**:
    `ev`, `araba`, `kitap`, `okul`, `kedi`, `masa`, `çocuk`, `şehir`, `arkadaş`, `su`,
    `bahçe`, `kapı`. Учтены смягчение `p → b` и `k → ğ` только перед гласной (`kitabı`,
    но `kitapta`; `çocuğu`, но `çocukta`), буферная `y` после гласной (`arabayı`, `suyu`)
    и гармония гласных во множественном числе (`-lar/-ler`).
  - **8 местоимений** `GRAMMAR_PRONOUNS` × 5 падежей = **40 форм**: `ben`, `sen`, `o`,
    `biz`, `siz`, `onlar`, `bu`, `şu` с особыми формами `bana`, `sana`, `onu`, `bunu`, `şunu`.
  - `getGrammarAudioManifest()` — единый список всех 408 записей грамматики (`out`, `text`,
    `rate`); хелперы `verbFormId`, `nounFormId`, `pronounFormId`, `caseQuestionId` дают
    ASCII-идентификаторы файлов.
- `app/app/grammar/[topic]/page.tsx` и `components/grammar/GrammarExplorer.tsx` — клиентский
  переключатель глаголов, существительных и местоимений с `aria-pressed` у кнопок, остановкой
  текущей озвучки при смене слова и сетками CSS grid, которые складываются в одну-две колонки
  на узких экранах без горизонтального скролла (360px+).

### Заставка при входе

`components/layout/SplashScreen.tsx` подключена в корневом `app/layout.tsx` и рендерится в SSR
на всех страницах, поэтому видна с первого кадра и на гостевом лендинге, и при заходе в кабинет
`/app` (включая редирект вошедшего пользователя с `/` в `/app`). Повторно при клиентских
переходах между разделами она не появляется.

- Держится **3 секунды**: 3000 мс показа (`SPLASH_DURATION_MS`, прогресс 0→100% через
  `requestAnimationFrame`) + 350 мс плавного исчезновения (`SPLASH_FADE_MS`), итого ~3,35 с.
  На `<html>` ставятся `data-splash-completed="full"` и `data-splash-duration-ms` для проверки
  фактической длительности.
- Дизайн: объёмные 3D-тюльпаны (градиенты, тени, лёгкое покачивание, парящие лепестки и искры)
  на мягком цветном свечении, надпись `lale.`, слоган и полоса прогресса (`role="progressbar"`)
  с процентами внизу экрана. Кнопки «Пропустить» нет. Пока заставка активна, прокрутка `body`
  заблокирована и восстанавливается при закрытии и при размонтировании.
- На гостевом лендинге дополнительно `LandingScrollLock` ставит `data-landing-locked` на
  `<html>`: страница занимает ровно один экран (`h-dvh`), прокрутка вниз заблокирована до
  перехода по CTA «Начать 2 месяца бесплатно» на `/register`.
- При `prefers-reduced-motion: reduce` все анимации отключены глобальными правилами CSS,
  тюльпаны статичны, прогресс сразу 100%, но экран всё равно держится 3 с.

---

## Частотный словарь 5000 слов

Самостоятельная учебная база в кабинете `/app/vocab` — 5000 самых частых турецких лемм. Она
не зависит от тренажёра на 84 карточки и хранит свой прогресс. Первые 500 слов (id 1–500) —
отобранная вручную база с переводом, категорией, примером и записанной озвучкой; слова
id 501+ — дополнительный частотный словарь с переводом и категорией (без примеров; озвучка
через Web Speech API).

### Источники и лицензии

- **Shiberu Turkish Word Frequency List 2026** — 80 000 лемм, от частых к редким:
  <https://shiberu.app/turkish-frequency-list>, файл
  <https://shiberu.app/data/frequency/tr-frequency-2026.tsv> (TSV, UTF-8:
  `rank`, `lemma`, `per_million`).
- **FreeDict rus-tur** и **Wiktionary (English / Russian)** — открытые словари, из которых
  взяты и согласованы русские переводы дополнительных слов.
- Все источники распространяются на условиях **CC BY-SA 4.0**; текст лицензии лежит в
  `data/LICENSE-CC-BY-SA-4.0.txt`, атрибуция и кредиты корпусов — в
  `data/turkish-words.SOURCE.md`. База Lale — производное произведение на тех же
  условиях: при переиспользовании указывайте Shiberu, FreeDict и Wiktionary и сохраняйте
  CC BY-SA 4.0.
- Из первых 522 лемм исходного списка Shiberu (ранги 1–522) исключены 26 записей — имена
  собственные, аббревиатуры, разговорные/неоднозначные варианты (полный список —
  `selection.excludedLemmas` в `data/turkish-words.meta.json`); осталось 500 базовых слов,
  последнее — `yayın` (ранг 522).
- Дополнение (id 501–5000) — 4500 слов из частотного списка Shiberu (ранги 523–78 705,
  последнее — `gözyaşı`), для которых найдены русские переводы. Всего 5000 слов.
- Покрытие корпуса (сумма `per_million` / 10 000): **Топ-50 — 25,9%**, **Топ-100 — 33,6%**,
  **Топ-300 — 49%**, **Топ-500 — 56,5%**, **Топ-1000 — 66,8%**, **Топ-2000 — 75,4%**,
  **Топ-3000 — 79,1%**, **все 5000 — 82,2%** — эти значения показывает интерфейс.

### Формат и состав

`data/turkish-words.json` — массив из 5000 объектов (UTF-8 без BOM, `id` 1..5000 по
частотности, порядок совпадает со списком Shiberu). У первых 500 слов есть поля
`example_tr` и `example_ru`, у остальных их нет:

```json
{
  "id": 1,
  "tr": "ve",
  "ru": "и, а",
  "category": "союз",
  "example_tr": "Çay ve kahve içiyoruz.",
  "example_ru": "Мы пьём чай и кофе."
}
```

```json
{
  "id": 501,
  "tr": "içermek",
  "ru": "содержать, включать",
  "category": "глагол"
}
```

Категории (`category`, 12 значений): существительное — 3476, глагол — 641,
прилагательное — 598, наречие — 150, послелог — 31, местоимение — 26, союз — 24,
числительное — 24, частица — 11, междометие — 8, вопрос — 7, связка — 4. Глаголы
записаны инфинитивами, словарные формы — строчными буквами. Русские переводы и
категории базовых 500 слов и примеры составлены в рамках проекта; переводы и категории
дополнительных слов получены из открытых словарей и прошли автоматическую проверку и
ручную правку частотных ошибок (не проверены носителем). Частотность и отбор лемм взяты
из списка Shiberu.

### Как пересобрать

- Исходники для сборки:
  - `data/turkish-words.source.psv` — 500 базовых строк, 5 полей через `|`
    (`tr|ru|category|example_tr|example_ru`) в частотном порядке;
  - `data/turkish-words.extra.psv` — 4500 дополнительных строк, 3 поля через `|`
    (`tr|ru|category`) в частотном порядке начиная с ранга 523.
- `scripts/build-words.mjs` читает оба PSV, сверяет леммы с TSV Shiberu и проверяет: 500
  базовых строк, не меньше 5000 слов всего, `id` 1..N, уникальность `tr` (у базовых —
  также `ru` и `example_tr`), непустые поля, нижний регистр турецких лемм, категорию из
  списка 12, завершающий знак препинания в примерах, кириллицу в русских переводах,
  отсутствие дублей и BOM. Дополнительные леммы обязаны идти после базовых и в порядке
  возрастания ранга Shiberu. Результат — `data/turkish-words.json` и
  `data/turkish-words.meta.json` (источники, отбор, покрытие по уровням, счётчики категорий).

```bash
# локальный TSV (например, скачанный с сайта Shiberu):
npm run build:words -- --source path/to/tr-frequency-2026.tsv
# без --source скрипт скачает актуальный TSV по URL из data/turkish-words.meta.json:
npm run build:words
```

### Интерфейс и прогресс

- `app/app/vocab/page.tsx` (`VocabExplorer` с `syncToAccount`); `components/vocab/VocabExplorer.tsx` —
  клиентский исследователь словаря, `VocabCard.tsx` — карточка слова,
  `useVocabProgress.ts` — гидратация и запись прогресса.
- `lib/vocab.ts` — данные и логика: `VOCAB_WORDS` (типизированный импорт JSON),
  `VOCAB_LEVELS`, `VOCAB_CATEGORIES`, `VOCAB_CATEGORY_META`, `filterVocab`, `foldSearch`,
  `sanitizeVocabProgress`, `toggleVocabStatus`, `countVocabStatuses`, `formatVocabPercent`.
- Возможности: поиск по турецкому слову и русскому переводу без учёта регистра и
  диакритики (`cok` → `çok`, `вода` → `su`, `еще` → `ещё`); уровни «Топ-50 / Топ-100 /
  Топ-300 / Топ-1000 / Топ-3000 / Все 5000» с покрытием корпуса; фильтры по категориям и
  статусу («Все», «Не отмечено», «Выучено», «Повторить»); счётчики «Выучено / Повторить /
  Осталось», прогресс-бар и процент; сетка карточек по 24 с кнопкой «Показать ещё»;
  пустое состояние со сбросом фильтров. На карточке — категория, номер, турецкое слово,
  кнопка озвучки, перевод, а у первых 500 слов — пример с переводом и кнопки
  «Выучено» / «Повторить». Для слов id 501+ `src` не передаётся и озвучка сразу идёт
  через Web Speech API.
- Прогресс: в кабинете (`/app/vocab`, `syncToAccount`) хранится на сервере через
  `AccountProvider` и синхронизируется с `/api/progress`; локальный формат
  `localStorage["lale.vocab.v1"]` (`{ "version": 1, "status": { "<id>": "learned" | "repeat" } }`)
  поддерживается в `useVocabProgress` и может быть однократно импортирован в аккаунт при входе.
  При чтении `sanitizeVocabProgress` отбрасывает чужие id, неизвестные статусы и повреждённый JSON
  (с предупреждением в интерфейсе). Повторный клик по активной кнопке снимает отметку,
  клик по второй — меняет статус.

---

## Деплой

### Вариант A. Vercel (рекомендуется для Next.js)

На Vercel **обязателен внешний PostgreSQL** (`DATABASE_URL` или `POSTGRES_URL`), иначе серверless
не сможет хранить аккаунты и XP между вызовами: API вернёт `503 DATABASE_NOT_CONFIGURED`, а на
страницах `/login` и `/register` появится вежливое уведомление о том, что сервис аккаунтов ещё
настраивается (гостевой лендинг при этом полностью работает).

Подойдёт **Neon** (бесплатный тариф: создайте проект на <https://neon.tech>, скопируйте pooled
connection string) или **Vercel Postgres / Marketplace Postgres** (сам подставит `DATABASE_URL`/`POSTGRES_URL`).

```bash
npm i -g vercel
vercel login
vercel link
vercel env add DATABASE_URL production           # postgresql://...neon.tech/...?sslmode=require
vercel env add NEXT_PUBLIC_SITE_URL production   # https://lale-turkish.vercel.app (или свой домен)
vercel env add RESEND_API_KEY production
vercel env add CONTACT_TO_EMAIL production
vercel env add CONTACT_FROM_EMAIL production
vercel env add NEXT_PUBLIC_CONTACT_EMAIL production   # опционально
# Для платежей (когда готовы ключи мерчанта):
vercel env add PAYME_MERCHANT_ID production
vercel env add PAYME_SECRET_KEY production
vercel env add CLICK_MERCHANT_ID production
vercel env add CLICK_SERVICE_ID production
vercel env add CLICK_SECRET_KEY production
vercel --prod
```

`vercel.json` уже содержит `"framework": "nextjs"`. После добавления переменных окружения
нужна пересборка (deploy): `NEXT_PUBLIC_*` попадают в статику на этапе build, а серверные
переменные читаются функциями при деплое. Таблицы БД создаются автоматически при первом обращении.
Домен можно привязать в Project → Settings → Domains и продублировать его в
`NEXT_PUBLIC_SITE_URL`. Не забудьте указать публичный домен в callback URL мерчантов Payme/Click.

### Вариант B. Docker / VPS

```bash
cp .env.example .env
# отредактируйте .env: NEXT_PUBLIC_SITE_URL=https://ваш-домен, при желании Resend/webhook

docker compose up -d --build
docker compose logs -f lale
curl http://localhost:3000/api/health
```

- Порт хоста: `LALE_PORT` (по умолчанию 3000).
- `Dockerfile` — multi-stage `node:24-alpine`, standalone-сервер от непривилегированного
  пользователя `nextjs`, `HEALTHCHECK` на `/api/health`, volume `/app/.data`.
- По умолчанию контейнер хранит аккаунты/XP/платежи в SQLite `/app/.data/lale.sqlite` внутри
  volume `lale-data` — ничего дополнительно поднимать не нужно. Если задать `DATABASE_URL` в `.env`,
  приложение автоматически переключится на внешний PostgreSQL.
- `NEXT_PUBLIC_SITE_URL` и `NEXT_PUBLIC_CONTACT_EMAIL` передаются как build args
  (см. `docker-compose.yml`), поэтому после их изменения нужен `--build`.
- За обратным прокси (nginx/Caddy) проксируйте на `127.0.0.1:3000` и включите HTTPS.
- Файловый outbox лежит в volume `lale-data`; посмотреть сообщения:
  `docker compose exec lale sh -c 'tail -n 20 /app/.data/contact-outbox.jsonl'`.
- Очистка outbox не автоматизирована — файл растёт по одному JSON на сообщение.

### Вариант C. Standalone без Docker

```bash
npm ci
NEXT_PUBLIC_SITE_URL=https://ваш-домен npm run build
PORT=3000 npm start
```

---

## Проверки

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

- **Юнит-тесты** (`tests/unit`): 126 тестов в 9 файлах — интервалы и оценка SRS, очередь и
  доступность карточек, серия дней, недельная активность, санитизация `localStorage`,
  валидация формы, целостность данных 84 карточек (включая колоды «Животные» и
  «Местоимения»); база частотного словаря (500
  записей, `id` 1..500, UTF-8 и турецкие буквы `ğ, ş, ç, ı, ö, ü`, 12 категорий,
  метаданные источника) и логика `lib/vocab.ts` (поиск без диакритики, фильтры по
  уровням/категориям/статусам, санитизация прогресса, переключение отметок, проценты);
  азбука (29 букв в официальном порядке, без Q/W/X, 8 гласных и 21 согласная, ASCII-id,
  объяснения и примеры, заметки); грамматика (`grammar.test.ts` — состав времен и падежей,
  только турецкие буквы в формах, точные формы нерегулярных глаголов и склонений, манифест
  408 MP3); длительность заставки (`splash.test.ts` — `SPLASH_DURATION_MS = 3000`,
  затухание 350 мс);
  озвучка (пути `lib/audio.ts`, выбор турецкого голоса в
  `lib/speech.ts`, наличие, размер и MP3-заголовок всех 1634 файлов и отсутствие временных
  остатков в `public/audio/tr`); платформа (`platform.test.ts` — уровни/звания и пороги XP,
  тариф 2 месяца / 79 000 сум и `getSubscriptionAccess` на границах, слияние прогресса
  тренажёра/словаря/грамматики, `sanitizeGrammarProgress`, zod-схемы register/login/changePassword
  и `sanitizeNextPath` против open redirect, Payme checkout URL и декодирование параметров;
  `account-store.test.ts` на временном SQLite — регистрация и нормализация email, bcrypt-хэши,
  SHA-256 сессии и срок жизни, начисление XP и дедупликация повторных синхронизаций
  (тренажёр, дневная цель, словарь, грамматика, дневной вход, лимит накрутки reviews),
  сброс прогресса с сохранением XP, тестовый режим платежей, активация подписки с сохранением
  оставшихся дней trial, Payme JSON-RPC (auth, amount, Check/Create/Perform/Cancel/CheckTransaction)
  и Click prepare/complete/cancel).
- **E2E**: Playwright сам поднимает production-сервер на порту
  3200 (`node scripts/start-standalone.mjs`, `CONTACT_OUTBOX_DIR=.data/e2e-outbox`,
  `SQLITE_PATH=.data/e2e/lale-e2e.sqlite`, `E2E_RESET_DB=1`, `PAYMENTS_TEST_MODE=1`,
  `AUTH_COOKIE_SECURE=0`) и гоняет 8 сценариев в двух проектах (16 прогонов) —
  `desktop` (1440×900) и `mobile` (360×740, `isMobile`):
  - `tests/e2e/lale.spec.ts` (5 сценариев): гостевой лендинг — только hero, метаданные,
    canonical/OG, JSON-LD, отсутствие секций и футера, CTA «Начать 2 месяца бесплатно» ведёт
    на `/register`, «Тарифы» — на `/pricing`, блокировка прокрутки (`data-landing-locked`,
    wheel/`scrollTo` не двигают страницу), демо-озвучка Hero на десктопе (на мобильном
    декоративная карточка скрыта), отсутствие горизонтального переполнения; тема и её
    сохранение после reload; навигация и мобильное меню (1 ссылка «Тарифы» на десктопе при
    ширине ≥1280px, 3 ссылки в мобильном меню — «Тарифы», «Войти», «Начать бесплатно», на
    1024px десктопное меню скрыто и виден бургер); заставка (3D-тюльпаны, прогресс внизу,
    нет кнопки «Пропустить», ~3 секунды, статичный прогресс 100% и те же 3 секунды при
    `prefers-reduced-motion`); сервисные эндпоинты и заголовки безопасности (`/api/health`,
    CSP и др. заголовки `/`, `robots.txt` закрывает `/app/`, `sitemap.xml` содержит публичные
    страницы и не содержит кабинет, manifest, иконки, 404, валидация `/api/contact`).
  - `tests/e2e/platform.spec.ts` (3 последовательных сценария на проект): публичный
    `/pricing` (79 000 сум, 2 месяца), защита `/app` и `/app/trainer` редиректом на
    `/login?next=…`, webhook'и Payme/Click без ключей отвечают 503, регистрация через UI с
    переходом на `next`-раздел, 60-дневный trial с сервера, обход всех разделов кабинета
    через сайдбар (desktop) и дровер (mobile) без горизонтального переполнения и без записи
    прогресса в гостевые ключи `localStorage`; серверное начисление XP за оценку «Знаю» в
    тренажёре (+21 XP), «Выучено» в словаре 5000 (+10 XP) и снятие отметки без потери XP,
    изученную тему грамматики (+25 XP), сохранение после reload; смена имени в профиле,
    выход, редирект на `/login`, неверный пароль, повторный вход с тем же XP и прогрессом,
    биллинг (ошибка Payme 503 → тестовая активация подписки → `data-status="active"`,
    сохраняется после reload, история платежей), заход вошедшего пользователя на `/` ведёт
    на `/app` с показом заставки (без «Пропустить»), публичность `/pricing` без сайдбара.
  В сценариях тренажёра и словаря также проверяется запуск/остановка озвучки по
  `data-audio-state`. Помощник `waitForSplashEnd` в `lale.spec.ts` дожидается исчезновения
  заставки (около 3,35 с) перед взаимодействием с лендингом.
- Браузер: установленный **Microsoft Edge** (`channel: "msedge"`). На Linux/CI замените
  канал на `chromium` и выполните `npx playwright install chromium` (или задайте свой канал).
- Скриншоты E2E складываются в `.artifacts/e2e/`, трейсы упавших тестов — в
  `.artifacts/playwright/`.

Перед E2E нужен свежий `npm run build`: Playwright не собирает проект, а запускает готовый
standalone-сервер.

---

## Структура проекта

```
app/
  layout.tsx                  корневой layout: шрифты, метаданные, скрипт темы, SplashScreen, AudioProvider, skip-link
  (landing)/                  гостевой лендинг-одноэкранник: layout.tsx (Header, h-dvh без Footer),
                              page.tsx (только Hero + LandingScrollLock + JSON-LD, редирект вошедших в /app)
  (marketing)/                публичные страницы с Header/Footer: layout.tsx, login/page.tsx,
                              register/page.tsx, pricing/page.tsx
  app/                        личный кабинет (noindex, боковое меню; заставка наследуется из root layout):
                              layout.tsx, page.tsx (дашборд), words/, trainer/, vocab/,
                              grammar/page.tsx + grammar/[topic]/page.tsx, alphabet/,
                              billing/, profile/
  globals.css                 токены светлой/тёмной темы, утилиты, анимации, reduced-motion
  api/auth/                   register, login, logout, me
  api/profile/route.ts        смена имени и пароля
  api/progress/route.ts       GET/POST/DELETE прогресса и серверного XP
  api/payments/               checkout, payme (JSON-RPC), click (prepare/complete), test-activate
  api/contact/route.ts        приём формы: валидация, анти-спам, rate limit, доставка
  api/health/route.ts         health-check
  robots.ts, sitemap.ts, manifest.ts, not-found.tsx
components/
  layout/                     Header (1 пункт десктоп, 3 ссылки в мобильном меню), Footer, ThemeToggle,
                              SplashScreen, LandingScrollLock
  sections/                   Hero (гостевой лендинг); MethodSection, AlphabetSection, TrainerSection,
                              GrammarSection, VocabSection, FaqSection, ContactSection — прежние гостевые
                              секции, на лендинге больше не рендерятся
  auth/AuthForm.tsx           форма входа/регистрации с zod-валидацией и понятными ошибками
  platform/                   account-context (синхронизация с сервером и XP-тосты), PlatformShell (сайдбар),
                              DashboardView, WordsDecksView, GrammarProgressViews, BillingView, ProfileView
  alphabet/                   AlphabetExplorer (сетка букв, карточка буквы, озвучка)
  grammar/                    GrammarExplorer (проп section — фильтр блоков verbs/nouns/pronouns)
  audio/                      AudioProvider, audio-context, SpeakButton
  trainer/                    Trainer, TrainerDashboard, TrainerSession, TrainerSummary, useTrainer, deckTones
  vocab/                      VocabExplorer, VocabCard, useVocabProgress
  contact/ContactForm.tsx
  ui/                         Icons, Logo
data/
  cards.ts                    84 карточки, 7 колод (greetings, cafe, city, time, travel, animals, pronouns), lookup-карты
  alphabet.ts                 29 турецких букв, заметки азбуки, lookup-карта
  grammar.ts                  10 глаголов × 4 времени × 6 лиц, 12 существительных и 8 местоимений в 5 падежах, манифест MP3
  faq.ts                      9 вопросов FAQ (используются в JSON-LD)
  turkish-words.json          500 частотных турецких слов: id, tr, ru, category, example_tr, example_ru
  turkish-words.meta.json     источник, отбор, покрытие корпуса, счётчики категорий
  turkish-words.source.psv    исходные строки для пересборки словаря
  turkish-words.SOURCE.md     атрибуция Shiberu и условия CC BY-SA 4.0
  LICENSE-CC-BY-SA-4.0.txt    текст лицензии исходного частотного списка
lib/
  db.ts                       двойной драйвер БД: node:sqlite локально/Docker ↔ pg Pool при DATABASE_URL
  store.ts                    пользователи, сессии (SHA-256), прогресс и начисление XP с дедупликацией
  session.ts                  httpOnly cookie lale_session, getCurrentSessionInfo, guard страниц
  auth-shared.ts              zod-схемы register/login/changePassword, sanitizeNextPath
  billing-store.ts            таблицы subscriptions/payments, Payme/Click конфиг, активация оплаты
  payme.ts, click.ts          обработка webhook Payme (JSON-RPC, Basic Auth) и Click (MD5, action 0/1)
  subscription.ts             trial 60 дней, цена 79 000 UZS, getSubscriptionAccess, formatUzs/formatRuDate
  xp.ts                       уровни/звания, константы XP, mergeTrainerStates/Vocab/Grammar
  platform-guard.ts           requirePlatformPage для серверных страниц кабинета
  grammarTopics.ts            список тем грамматики и sanitizeGrammarProgress
  srs.ts, vocab.ts            интервальный алгоритм и логика словаря 500
  contact.ts, contact-delivery.ts, audio.ts, speech.ts, site.ts, format.ts, date.ts, cn.ts
scripts/
  generate-audio.mjs          генерация MP3 через node-edge-tts (Edge TTS, tr-TR-EmelNeural)
  build-words.mjs             сборка и проверка data/turkish-words.json по TSV Shiberu
  generate-assets.mjs         генерация иконок и og.png через sharp
  start-standalone.mjs        запуск standalone-сервера (абсолютные SQLITE_PATH/OUTBOX, E2E_RESET_DB)
  capture-preview.mjs         вспомогательные скриншоты через Playwright (не входит в тесты)
tests/
  unit/                       Vitest (alphabet, audio, contact, grammar, splash, srs, vocab, platform, account-store)
  e2e/                        Playwright (lale.spec.ts — лендинг, platform.spec.ts — кабинет/XP/подписка)
public/                       icon.svg, icon-192.png, icon-512.png, apple-icon.png, og.png
  audio/tr/                   1634 MP3: alphabet/{letters,examples}, cards/{words,examples}, vocab/{words,examples}, grammar/{forms,examples}
Dockerfile, docker-compose.yml, vercel.json, .env.example
```

### Как устроен тренажёр

- Состояние: в кабинете `/app/trainer` — `AccountProvider` загружает прогресс с сервера
  (`GET /api/progress`), хранит его в памяти и сохраняет на сервер (`POST /api/progress`) с
  дебаунсом и при закрытии/скрытии вкладки. Локальный формат `localStorage["lale.trainer.v1"]`
  (`{ version, dailyGoal, progress, activity }`) поддерживается для совместимости и однократного
  импорта ранее сохранённого гостевого прогресса при входе; отдельного гостевого тренажёра на
  лендинге больше нет. При чтении JSON проверяется `sanitizeTrainerState` (битые поля
  отбрасываются, чужие id удаляются).
- Оценки: **Ещё раз** — повтор через 10 минут, серия повторений сбрасывается, ease −0.2;
  **Трудно** — интервал `ceil(предыдущий × 1.2)` (для нового слова 1 день), ease −0.15;
  **Знаю** — 1 день → 3 дня → `round(интервал × ease)` дней, ease +0.1. Ease ограничен
  диапазоном 1.3–3.0.
- Подход: до `dailyGoal` карточек (10/20/30) или до `dailyGoal` повторений сверх цели;
  если по расписанию ничего не доступно, смешанная кнопка запускает «повтор вне расписания»
  (`includeNotDue`). Карточки, оценённые как «Ещё раз», возвращаются в текущем подходе
  через 3 позиции.
- Горячие клавиши в подходе: `Пробел`/`Enter` — показать перевод, `1`/`2`/`3` — оценки.
- Тема: `localStorage["lale.theme"]` (`light`/`dark`), при первом визите — системная
  `prefers-color-scheme`; класс `.dark` ставится синхронным скриптом в `<head>` до отрисовки.

### Контент

Все слова, переводы, примеры и описания колод тренажёра лежат в `data/cards.ts`
(тип `Card`/`Deck`), FAQ — в `data/faq.ts`. Чтобы добавить карточку, достаточно расширить
массив `CARDS` (id должен быть уникальным, `deckId` — существующим). Словарь 5000 слов
живёт отдельно: `data/turkish-words.json` (сборка — `data/turkish-words.source.psv`,
`data/turkish-words.extra.psv` и `scripts/build-words.mjs`, см. раздел «Частотный словарь
5000 слов»). Буквы, подсказки,
описания и примеры азбуки — в `data/alphabet.ts`. Формы времен, склонений и примеры
грамматики заданы явными строками в `data/grammar.ts` (без импортов). Если меняете турецкий текст в
`data/cards.ts`, `data/alphabet.ts`, `data/grammar.ts` или первые 500 слов `data/turkish-words.json`,
перегенерируйте озвучку: `npm run generate:audio -- --force --only=cards` (или
`alphabet`/`vocab`/`grammar`, либо без `--only` для всего; `--only=vocab` обрабатывает только
id 1–500). `sitemap.xml` содержит публичные страницы (`/`, `/pricing`, `/login`, `/register`);
страницы кабинета `/app/*` закрыты от индексации и исключены из sitemap.

---

## Безопасность

- Заголовки в `next.config.ts`: CSP (`default-src 'self'`, `object-src 'none'`,
  `frame-ancestors 'none'`, `form-action 'self'`, `media-src 'self'` для озвучки;
  `'unsafe-eval'` и `ws:` только в dev),
  `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy`, `Cross-Origin-Opener-Policy`; `poweredByHeader: false`.
- `unsafe-inline` в `script-src` нужен для синхронного скрипта темы и JSON-LD; при желании
  можно перейти на nonce через middleware, но для статической главной это усложняет кэширование.
- Rate limit формы хранится в памяти процесса: при нескольких инстансах/репликах он
  работает отдельно на каждом. Для строгого лимита подключите внешнее хранилище (Redis/Upstash).

---

## Что не сделано в этой среде

- **Публичный деплой выполнен на Vercel**: проект `lale-turkish` подключён к GitHub-репозиторию
  `roviert/lale` (ветка `main`, автодеплой на каждый push), продакшен-адрес —
  <https://lale-turkish.vercel.app>. В переменных окружения Vercel (Production и Preview)
  задан `NEXT_PUBLIC_SITE_URL=https://lale-turkish.vercel.app`. Docker-образ в этой среде
  по-прежнему не собирался.
- **Регистрация в Яндекс.Вебмастере и Google Search Console**: сайт готов к индексации
  (`robots.txt`, `sitemap.xml`, canonical, `index, follow`), но добавление в панели
  вебмастеров требует подтверждения владения со стороны владельца аккаунтов.
- **Реальная отправка писем не проверялась**: нет `RESEND_API_KEY` и подтверждённого домена
  для `CONTACT_FROM_EMAIL`. Локально форма проверена через файловый outbox.
- **Docker-образ не собирался** (Docker в среде отсутствует); `Dockerfile` и
  `docker-compose.yml` написаны по стандартной схеме standalone, но требуют первого
  `docker compose up -d --build` на машине с Docker.
- **Переводы и примеры словаря 5000 слов не проверены носителем языка**: базовые 500
  слов с примерами составлены в рамках проекта, переводы и категории 4500 дополнительных
  слов получены из открытых словарей (FreeDict, Wiktionary) с автоматической проверкой и
  ручной правкой частотных ошибок; всё проверено скриптом сборки и тестами на
  целостность/UTF-8. Частотность и отбор лемм взяты из списка Shiberu. Перед публикацией
  как учебного материала желательна вычитка носителем или преподавателем, особенно
  переводы дополнительных слов и словосочетаний.
- **Азбука, грамматика и озвучка не проверены носителем языка**: русские подсказки, описания букв,
  формы и падежные таблицы (`data/alphabet.ts`, `data/grammar.ts`) составлены в рамках проекта; MP3 сгенерированы
  нейросетевым голосом Microsoft Edge TTS (`tr-TR-EmelNeural`) и проверены тестами на
  наличие/формат, но не прослушаны преподавателем. Для повторной генерации нужен доступ к
  онлайн-сервису Edge TTS; готовые файлы уже лежат в `public/audio/tr`.
