# Частотный словарь Lale: источники и лицензии

`data/turkish-words.json` — самостоятельная учебная база из 5000 турецких слов, собранная
проектом Lale на основе открытого частотного списка и открытых словарей.

## Источники

### 1. Shiberu Turkish Word Frequency List 2026

- **Название:** Shiberu Turkish Word Frequency List 2026 (80 000 лемм, от частых к редким).
- **Автор и страница:** Shiberu — https://shiberu.app/turkish-frequency-list
- **Файл-источник:** https://shiberu.app/data/frequency/tr-frequency-2026.tsv
  (TSV, UTF-8: `rank`, `lemma`, `per_million`).
- **Лицензия:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0) — текст лицензии сохранён рядом в
  [`LICENSE-CC-BY-SA-4.0.txt`](./LICENSE-CC-BY-SA-4.0.txt).
- **Официальная формулировка атрибуции:** «Shiberu Turkish Word Frequency List 2026 by
  Shiberu (https://shiberu.app/turkish-frequency-list), licensed under CC BY-SA 4.0».
- Из списка взяты леммы и частотность; порядок слов в словаре Lale совпадает с порядком
  частотности Shiberu.

### 2. FreeDict rus-tur

- **Название:** FreeDict Russian–Turkish / Turkish–Russian dictionary.
- **Страница:** https://freedict.org/
- **Лицензия:** CC BY-SA 4.0.
- **Использование:** русские переводы и значения для дополнительных слов словаря
  (id 501+), прошедшие автоматическую проверку и ручную правку частотных ошибок.

### 3. Wiktionary (English / Russian)

- **Название:** Wiktionary — свободный многоязычный словарь (английский и русский разделы).
- **Страница:** https://www.wiktionary.org/
- **Лицензия:** CC BY-SA 4.0.
- **Использование:** семантически согласованные русские переводы и толкования для
  дополнительных слов словаря (id 501+), а также проверка и уточнение переводов.

## Что изменено в базе Lale

### Базовые 500 слов (id 1–500)

Из верхней части списка Shiberu (ранги 1–522 исходного файла) отобраны первые **500**
словарных лемм. Исключены имена собственные, аббревиатуры, разговорные формы и
неоднозначные варианты, не подходящие для учебной леммы (полный список исключений — в
`data/turkish-words.meta.json`, поле `selection.excludedLemmas`).

Для каждой леммы проектом добавлены:

- `id` — порядковый номер по частотности (1–500);
- `ru` — краткий русский перевод;
- `category` — часть речи или функция слова (существительное, глагол, прилагательное,
  наречие, местоимение, союз, послелог, частица, вопрос, числительное, связка,
  междометие);
- `example_tr` и `example_ru` — короткий пример на турецком и его перевод.

### Дополнительные 4500 слов (id 501–5000)

Из списка Shiberu отобраны следующие по частотности леммы (ранги 523–78 705, последняя —
`gözyaşı`), для которых нашлись русские переводы в FreeDict и Wiktionary. Для них
указываются:

- `id` — порядковый номер по частотности (501–5000);
- `tr` — турецкая лемма;
- `ru` — русский перевод (может содержать несколько значений через запятую);
- `category` — часть речи.

Примеров и записанных MP3 у дополнительных слов нет; произношение озвучивается
синтезатором речи в браузере (Web Speech API). Переводы и категории дополнительных слов
прошли автоматическую проверку и ручную правку частотных ошибок, но не проверены
носителем языка.

Исходные строки для сборки лежат в:

- `data/turkish-words.source.psv` — 500 базовых строк (`tr|ru|category|example_tr|example_ru`);
- `data/turkish-words.extra.psv` — 4500 дополнительных строк (`tr|ru|category`).

Порядок слов и частотность взяты из списка Shiberu; переводы и категории базовых слов и
примеры составлены для проекта, переводы и категории дополнительных слов — на основе
FreeDict и Wiktionary. База Lale распространяется на условиях **CC BY-SA 4.0** как
производная от этих источников. При переиспользовании указывайте Shiberu, FreeDict и
Wiktionary и сохраняйте ту же лицензию.

## Исходные кредиты из README Shiberu

Список Shiberu построен на нескольких корпусах; при распространении копий базы
сохраняйте и эти кредиты:

- **FineWeb-2** (Hugging Face, `tur_Latn`), ODC-By 1.0, на основе Common Crawl —
  https://huggingface.co/datasets/HuggingFaceFW/fineweb-2
- **HPLT 2.0** (`tur_Latn`), упаковка CC0 1.0 — https://huggingface.co/datasets/HPLT/HPLT2.0_cleaned
- **форумы, Q&A и sözlük-сайты** из FineWeb-2 и HPLT 2.0 (см. выше)
- **OpenSubtitles** (OPUS, английско-турецкие пары) — http://www.opensubtitles.org/;
  P. Lison, J. Tiedemann (2016), «OpenSubtitles2016: Extracting Large Parallel Corpora from
  Movie and TV Subtitles», LREC 2016
- **YODAS** (ESPnet), турецкие субтитры `tr000`, CC BY 3.0 —
  https://huggingface.co/datasets/espnet/yodas
- **Турецкая Википедия** (дамп Wikimedia `20231101.tr`), CC BY-SA 4.0 —
  https://tr.wikipedia.org/

Подробности методики и исходный README доступны на странице списка.

## Как пересобрать файл

```bash
# исходный TSV можно скачать с https://shiberu.app/data/frequency/tr-frequency-2026.tsv
npm run build:words -- --source path/to/tr-frequency-2026.tsv
```

Без `--source` скрипт `scripts/build-words.mjs` скачает актуальный TSV с сайта Shiberu.
Скрипт проверяет количество строк, порядок и совпадение лемм с частотным списком,
уникальность слов, категории, наличие знаков препинания и кириллицы, после чего
записывает `data/turkish-words.json` и `data/turkish-words.meta.json`.
