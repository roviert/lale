# Lale — турецкий по карточкам

Адаптивный одностраничный сайт-тренажёр турецкого языка: 84 слова с переводом и примерами,
7 тематических колод (включая «Животные» и «Местоимения»), азбука из 29 турецких букв с русскими подсказками и примерами,
грамматика (времена глаголов «я сделал / я делаю / я буду делать» и склонения существительных и местоимений — таблицы только на турецком),
интервальное повторение (SRS), частотный словарь из 500 слов
(поиск без диакритики, категории, уровни Топ-50/100/300/500, отметки «Выучено» и
«Повторить»), готовая озвучка турецких слов, форм, примеров и букв, заставка при входе
с иконкой и загрузкой (не меньше 5 секунд), прогресс и серия дней
в браузере, FAQ, форма обратной связи, светлая/тёмная тема, SEO (метаданные, Open Graph,
JSON-LD, robots, sitemap, manifest, иконки).

Стек: **Next.js 16.5.3 (App Router, Turbopack)**, **React 19.3.1**, **TypeScript 6.0.3**
(strict, `noUncheckedIndexedAccess`), **Tailwind CSS 4.3.5**, **Vitest 5.1.2**,
**Playwright 1.66.1**. Шрифты Manrope и Unbounded подключены через `next/font/google`
(кириллица + латиница).

---

## Быстрый старт

Требования: Node.js **>= 22.12** (проверено на 26.15.1), npm.

```bash
npm install
npm run dev          # http://localhost:3000
```

Production-сборка и запуск standalone-сервера:

```bash
npm run build
npm start            # http://localhost:3000 (порт задаётся переменной PORT)
```

`npm start` запускает `scripts/start-standalone.mjs`: копирует `public` и `.next/static`
в `.next/standalone` и стартует `server.js` (Next.js standalone не делает этого сам).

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
хостинга. Все переменные необязательны для локального запуска.

| Переменная | Когда нужна | Назначение |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | продакшен | Публичный URL (например `https://lale.example`). Используется в `metadataBase`, canonical, Open Graph, `robots.txt`, `sitemap.xml`. **Подставляется в статику при сборке** — задавайте до `npm run build` (на Vercel — как переменную для Production и пересоберите проект). |
| `NEXT_PUBLIC_CONTACT_EMAIL` | опционально | E-mail для ссылки-фолбэка в форме, если доставка не настроена. Тоже вшивается при сборке. |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | вариант 1 доставки | Отправка письма через Resend API. Нужны все три. |
| `CONTACT_WEBHOOK_URL`, `CONTACT_WEBHOOK_SECRET` | вариант 2 | POST JSON на ваш webhook; секрет передаётся заголовком `X-Webhook-Secret`. |
| `CONTACT_OUTBOX_DIR` | вариант 3 | Каталог файлового outbox (по умолчанию `.data`). Работает на VPS/Docker/локально. |

---

## Форма обратной связи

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

### Турецкая азбука (`#alphabet`)

Раздел для новичков между «Методом» и «Тренажёром» — пункт «Азбука» в шапке, мобильном
меню и футере.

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
- `components/sections/AlphabetSection.tsx` — секция `#alphabet` с заголовком и заметками;
  `components/alphabet/AlphabetExplorer.tsx` — клиентский интерактив: сетка из 29 плиток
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
  Декоративная мини-подпись в «Методе» и фраза в футере не озвучены.
- CSP в `next.config.ts` разрешает локальные медиа (`media-src 'self'`); внешние TTS-запросы
  с клиента не выполняются.
- Переводы, описания букв и примеры азбуки, как и материалы словаря, не проверены
  носителем языка — перед публикацией желательна вычитка.

---

## Грамматика и заставка при входе

### Грамматика (`#grammar`)

Раздел между «Тренажёром» и «Топ-500» — пункт «Грамматика» в шапке, мобильном меню и
футере. Принцип: **внутри таблиц только турецкие формы, названия и вопросы падежей**,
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
- `components/sections/GrammarSection.tsx` — секция `#grammar` (`scroll-mt-20`);
  `components/grammar/GrammarExplorer.tsx` — клиентский переключатель глаголов,
  существительных и местоимений с `aria-pressed` у кнопок, остановкой текущей озвучки при
  смене слова и сетками CSS grid, которые складываются в одну-две колонки на узких экранах
  без горизонтального скролла (360px+).

### Заставка при входе

`components/layout/SplashScreen.tsx` подключена в `app/layout.tsx` и рендерится уже в SSR,
поэтому видна с первого кадра (и на главной, и на 404).

- Держится **не меньше 5 секунд**: 5200 мс показа (`SPLASH_DURATION_MS`, прогресс 0→100%
  через `requestAnimationFrame`) + 500 мс плавного исчезновения (`SPLASH_FADE_MS`),
  итого ~5,7 с. На `<html>` ставятся `data-splash-completed` (`full` или `skip`) и
  `data-splash-duration-ms` для проверки фактической длительности.
- Дизайн в стиле Lale: тюльпан `TulipMark` в светлой плашке с мягким свечением и
  расходящимися кольцами, надпись `lale.`, слоган, полоса прогресса (`role="progressbar"`)
  с процентами. Пока заставка активна, прокрутка `body` заблокирована и восстанавливается
  при закрытии и при размонтировании.
- Кнопка «Пропустить» закрывает заставку досрочно по желанию пользователя.
- При `prefers-reduced-motion: reduce` все анимации исчезновения отключены глобальными
  правилами CSS, тюльпан статичен, прогресс сразу 100%, но экран всё равно держится ≥ 5 с.

---

## Частотный словарь 500 слов

Самостоятельная учебная база в `#vocab` — 500 самых частых турецких лемм с переводом,
категорией и примером. Она не зависит от тренажёра на 84 карточки и хранит свой прогресс.

### Источник и лицензия

- **Shiberu Turkish Word Frequency List 2026** — 80 000 лемм, от частых к редким:
  <https://shiberu.app/turkish-frequency-list>, файл
  <https://shiberu.app/data/frequency/tr-frequency-2026.tsv> (TSV, UTF-8:
  `rank`, `lemma`, `per_million`).
- Лицензия исходного списка — **CC BY-SA 4.0**; текст лежит в
  `data/LICENSE-CC-BY-SA-4.0.txt`, атрибуция и кредиты корпусов — в
  `data/turkish-words.SOURCE.md`. База Lale — производное произведение на тех же
  условиях: при переиспользовании указывайте Shiberu и сохраняйте CC BY-SA 4.0.
- Из первых 522 лемм исходного списка (ранги 1–522) исключены 26 записей — имена
  собственные, аббревиатуры, разговорные/неоднозначные варианты (полный список —
  `selection.excludedLemmas` в `data/turkish-words.meta.json`); осталось 500 слов,
  последнее — `yayın` (ранг 522).
- Покрытие корпуса (сумма `per_million` / 10 000): **Топ-50 — 25,9%**, **Топ-100 —
  33,6%**, **Топ-300 — 49%**, **все 500 — 56,5%** — эти значения показывает интерфейс.

### Формат и состав

`data/turkish-words.json` — массив из 500 объектов (UTF-8 без BOM, `id` 1..500 по
частотности, порядок совпадает со списком Shiberu):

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

Категории (`category`, 12 значений): существительное — 257, глагол — 101,
прилагательное — 37, наречие — 33, местоимение — 18, союз — 14, послелог — 14,
частица — 8, вопрос — 6, числительное — 6, связка — 4, междометие — 2. Глаголы
записаны инфинитивами, словарные формы — строчными буквами. Русские переводы,
категории и примеры составлены в рамках проекта (не проверены носителем); частотность
и отбор лемм взяты из списка Shiberu.

### Как пересобрать

- Исходник для сборки — `data/turkish-words.source.psv`: 500 строк, 5 полей через `|`
  (`tr|ru|category|example_tr|example_ru`) в частотном порядке.
- `scripts/build-words.mjs` читает PSV, сверяет леммы с TSV Shiberu и проверяет: 500
  строк, `id` 1..500, уникальность `tr`, `ru` и `example_tr`, непустые поля, нижний
  регистр турецких лемм, категорию из списка 12, завершающий знак препинания в
  примерах, кириллицу в русских полях, отсутствие BOM. Результат — `data/turkish-words.json`
  и `data/turkish-words.meta.json` (источник, отбор, покрытие, счётчики категорий).

```bash
# локальный TSV (например, скачанный с сайта Shiberu):
npm run build:words -- --source path/to/tr-frequency-2026.tsv
# без --source скрипт скачает актуальный TSV по URL из data/turkish-words.meta.json:
npm run build:words
```

### Интерфейс и прогресс

- `components/sections/VocabSection.tsx` — секция `#vocab` (пункт «Топ-500» в шапке и
  футере); `components/vocab/VocabExplorer.tsx` — клиентский исследователь словаря,
  `VocabCard.tsx` — карточка слова, `useVocabProgress.ts` — гидратация и запись прогресса.
- `lib/vocab.ts` — данные и логика: `VOCAB_WORDS` (типизированный импорт JSON),
  `VOCAB_LEVELS`, `VOCAB_CATEGORIES`, `VOCAB_CATEGORY_META`, `filterVocab`, `foldSearch`,
  `sanitizeVocabProgress`, `toggleVocabStatus`, `countVocabStatuses`, `formatVocabPercent`.
- Возможности: поиск по турецкому слову и русскому переводу без учёта регистра и
  диакритики (`cok` → `çok`, `вода` → `su`, `еще` → `ещё`); уровни «Топ-50 / Топ-100 /
  Топ-300 / Все 500» с покрытием корпуса; фильтры по категориям и статусу («Все»,
  «Не отмечено», «Выучено», «Повторить»); счётчики «Выучено / Повторить / Осталось»,
  прогресс-бар и процент; сетка карточек по 24 с кнопкой «Показать ещё»; пустое
  состояние со сбросом фильтров. На карточке — категория, номер, турецкое слово,
  перевод, пример с переводом и кнопки «Выучено» / «Повторить».
- Прогресс: `localStorage["lale.vocab.v1"]` в формате
  `{ "version": 1, "status": { "<id>": "learned" | "repeat" } }`. При чтении
  `sanitizeVocabProgress` отбрасывает чужие id, неизвестные статусы и повреждённый JSON
  (с предупреждением в интерфейсе). Повторный клик по активной кнопке снимает отметку,
  клик по второй — меняет статус; на сервер ничего не отправляется.

---

## Деплой

### Вариант A. Vercel (рекомендуется для Next.js)

```bash
npm i -g vercel
vercel login
vercel link
vercel env add NEXT_PUBLIC_SITE_URL production   # https://ваш-домен
vercel env add RESEND_API_KEY production
vercel env add CONTACT_TO_EMAIL production
vercel env add CONTACT_FROM_EMAIL production
vercel env add NEXT_PUBLIC_CONTACT_EMAIL production   # опционально
vercel --prod
```

`vercel.json` уже содержит `"framework": "nextjs"`. После добавления переменных окружения
нужна пересборка (deploy), потому что `NEXT_PUBLIC_*` попадают в статику на этапе build.
Домен можно привязать в Project → Settings → Domains и продублировать его в
`NEXT_PUBLIC_SITE_URL`.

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

- **Юнит-тесты** (`tests/unit`): 83 теста — интервалы и оценка SRS, очередь и
  доступность карточек, серия дней, недельная активность, санитизация `localStorage`,
  валидация формы, целостность данных 84 карточек (включая колоды «Животные» и
  «Местоимения»); база частотного словаря (500
  записей, `id` 1..500, UTF-8 и турецкие буквы `ğ, ş, ç, ı, ö, ü`, 12 категорий,
  метаданные источника) и логика `lib/vocab.ts` (поиск без диакритики, фильтры по
  уровням/категориям/статусам, санитизация прогресса, переключение отметок, проценты);
  азбука (29 букв в официальном порядке, без Q/W/X, 8 гласных и 21 согласная, ASCII-id,
  объяснения и примеры, заметки); грамматика (`grammar.test.ts` — состав времен и падежей,
  только турецкие буквы в формах, точные формы нерегулярных глаголов и склонений, манифест
  408 MP3); длительность заставки (`splash.test.ts` — `SPLASH_DURATION_MS >= 5000`);
  озвучка (пути `lib/audio.ts`, выбор турецкого голоса в
  `lib/speech.ts`, наличие, размер и MP3-заголовок всех 1634 файлов и отсутствие временных
  остатков в `public/audio/tr`).
- **E2E** (`tests/e2e/lale.spec.ts`): Playwright сам поднимает production-сервер на порту
  3200 (`node scripts/start-standalone.mjs`, `CONTACT_OUTBOX_DIR=.data/e2e-outbox`) и гоняет
  12 сценариев в двух проектах (24 прогона) — `desktop` (1440×900) и `mobile` (360×740, `isMobile`):
  метаданные/JSON-LD/FAQ/консоль, тема и её сохранение, навигация и мобильное меню
  (7 пунктов на десктопе, 8 ссылок в мобильном меню вместе с кнопкой, проверка шапки на 1024px),
  полный цикл тренажёра (10 карточек → итоги → обзор → reload → сброс), новые колоды
  «Животные» и «Местоимения» (запуск по отдельности, озвучка слова, отсутствие переполнения),
  грамматика (формы «я сделал / я делаю / я буду делать» и `geniş zaman`, переключение глаголов,
  существительных и местоимений, отсутствие кириллицы внутри таблиц, озвучка форм/вопросов/примеров
  и HTTP 200 MP3, ширины 360–1440), заставка (прогресс, не меньше 5 секунд, восстановление скролла
  и повторный показ ≥ 5 с при `prefers-reduced-motion`),
  частотный словарь (уровни, категории, поиск без диакритики, «Показать ещё», отметки, reload и
  фильтры статусов), азбука (29 плиток, переключение букв и примеров, озвучка, заметки,
  отсутствие переполнения), уведомление при недоступности MP3 и запасного голоса, форма
  (валидация → успех → запись в outbox), сервисные эндпоинты и заголовки безопасности.
  В сценариях тренажёра и словаря также проверяется запуск/остановка озвучки по
  `data-audio-state`. Общий помощник `openHome` и обработка `reload` закрывают заставку
  через «Пропустить» с повторами до гидратации, чтобы остальные сценарии не ждали 5,7 с.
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
  layout.tsx            шрифты, метаданные, OG/Twitter, иконки, скрипт темы, SplashScreen, AudioProvider, Header/Footer
  page.tsx              главная: JSON-LD (WebApplication + FAQPage) и секции (включая GrammarSection)
  globals.css           токены светлой/тёмной темы, утилиты, анимации (эквалайзер, заставка), reduced-motion
  api/contact/route.ts  приём формы: валидация, анти-спам, rate limit, доставка
  api/health/route.ts   health-check
  robots.ts, sitemap.ts, manifest.ts, not-found.tsx
components/
  layout/               Header (мобильное меню), Footer, ThemeToggle, SplashScreen (заставка ≥ 5 с)
  sections/             Hero, MethodSection, AlphabetSection, TrainerSection, GrammarSection, VocabSection, FaqSection, ContactSection
  alphabet/             AlphabetExplorer (сетка букв, карточка буквы, озвучка)
  grammar/              GrammarExplorer (времена глаголов и склонения с озвучкой, только турецкие таблицы)
  audio/                AudioProvider, audio-context, SpeakButton
  trainer/              Trainer, TrainerDashboard, TrainerSession, TrainerSummary, useTrainer, deckTones
  vocab/                VocabExplorer, VocabCard, useVocabProgress
  contact/ContactForm.tsx
  ui/                   Icons, Logo
data/
  cards.ts              84 карточки, 7 колод (greetings, cafe, city, time, travel, animals, pronouns), lookup-карты
  alphabet.ts           29 турецких букв, заметки азбуки, lookup-карта
  grammar.ts            10 глаголов × 4 времени × 6 лиц, 12 существительных и 8 местоимений в 5 падежах, манифест MP3
  faq.ts                9 вопросов FAQ (используются и в разметке, и в JSON-LD)
  turkish-words.json    500 частотных турецких слов: id, tr, ru, category, example_tr, example_ru
  turkish-words.meta.json  источник, отбор, покрытие корпуса, счётчики категорий
  turkish-words.source.psv  исходные строки для пересборки словаря
  turkish-words.SOURCE.md  атрибуция Shiberu и условия CC BY-SA 4.0
  LICENSE-CC-BY-SA-4.0.txt текст лицензии исходного частотного списка
lib/
  srs.ts                интервальный алгоритм, очередь, серия, статистика, sanitizeTrainerState
  vocab.ts              типы слов, уровни, поиск без диакритики, фильтры, sanitize прогресса
  contact.ts            общая валидация формы
  contact-delivery.ts   Resend → webhook → outbox
  audio.ts              пути к MP3 азбуки, карточек, словаря и грамматики
  speech.ts             выбор турецкого голоса Web Speech API (запасная озвучка)
  site.ts, format.ts, date.ts, cn.ts
scripts/
  generate-audio.mjs    генерация MP3 через node-edge-tts (Edge TTS, tr-TR-EmelNeural)
  build-words.mjs       сборка и проверка data/turkish-words.json по TSV Shiberu
  generate-assets.mjs   генерация иконок и og.png через sharp
  start-standalone.mjs  запуск standalone-сервера
  capture-preview.mjs   вспомогательные скриншоты через Playwright (не входит в тесты)
tests/
  unit/                 Vitest (alphabet, audio, contact, grammar, splash, srs, vocab)
  e2e/                  Playwright
public/                 icon.svg, icon-192.png, icon-512.png, apple-icon.png, og.png
  audio/tr/             1634 MP3: alphabet/{letters,examples}, cards/{words,examples}, vocab/{words,examples}, grammar/{forms,examples}
Dockerfile, docker-compose.yml, vercel.json, .env.example
```

### Как устроен тренажёр

- Состояние: `localStorage["lale.trainer.v1"]` — `{ version, dailyGoal, progress, activity }`.
  Регистрации и сервера нет, учебные данные никуда не отправляются. При загрузке JSON
  проверяется `sanitizeTrainerState` (битые поля отбрасываются, чужие id карточек удаляются).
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
массив `CARDS` (id должен быть уникальным, `deckId` — существующим). Словарь 500 слов
живёт отдельно: `data/turkish-words.json` (сборка — `data/turkish-words.source.psv` и
`scripts/build-words.mjs`, см. раздел «Частотный словарь 500 слов»). Буквы, подсказки,
описания и примеры азбуки — в `data/alphabet.ts`. Формы времен, склонений и примеры
грамматики заданы явными строками в `data/grammar.ts` (без импортов). Если меняете турецкий текст в
`data/cards.ts`, `data/alphabet.ts`, `data/grammar.ts` или `data/turkish-words.json`, перегенерируйте озвучку:
`npm run generate:audio -- --force --only=cards` (или `alphabet`/`vocab`/`grammar`, либо без `--only`
для всего). `sitemap.xml` содержит только главную, так как сайт одностраничный.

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
- **Переводы и примеры словаря 500 слов не проверены носителем языка**: русские
  переводы, категории и примеры составлены в рамках проекта и проверены скриптом
  сборки и тестами на целостность/UTF-8; частотность и отбор лемм взяты из списка
  Shiberu. Перед публикацией как учебного материала желательна вычитка носителем или
  преподавателем.
- **Азбука, грамматика и озвучка не проверены носителем языка**: русские подсказки, описания букв,
  формы и падежные таблицы (`data/alphabet.ts`, `data/grammar.ts`) составлены в рамках проекта; MP3 сгенерированы
  нейросетевым голосом Microsoft Edge TTS (`tr-TR-EmelNeural`) и проверены тестами на
  наличие/формат, но не прослушаны преподавателем. Для повторной генерации нужен доступ к
  онлайн-сервису Edge TTS; готовые файлы уже лежат в `public/audio/tr`.
