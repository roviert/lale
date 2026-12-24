# Частотный словарь Lale: источник и лицензия

`data/turkish-words.json` — самостоятельная учебная база из 500 турецких слов, собранная
проектом Lale на основе открытого частотного списка.

## Источник

- **Название:** Shiberu Turkish Word Frequency List 2026 (80 000 лемм, от частых к редким).
- **Автор и страница:** Shiberu — https://shiberu.app/turkish-frequency-list
- **Файл-источник:** https://shiberu.app/data/frequency/tr-frequency-2026.tsv
  (TSV, UTF-8: `rank`, `lemma`, `per_million`).
- **Лицензия:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0) — текст лицензии сохранён рядом в
  [`LICENSE-CC-BY-SA-4.0.txt`](./LICENSE-CC-BY-SA-4.0.txt).
- **Официальная формулировка атрибуции:** «Shiberu Turkish Word Frequency List 2026 by
  Shiberu (https://shiberu.app/turkish-frequency-list), licensed under CC BY-SA 4.0».

## Что изменено в базе Lale

Из верхней части списка (ранги 1–522 исходного файла) отобраны первые **500** словарных
лемм. Исключены имена собственные, аббревиатуры, разговорные формы и неоднозначные
варианты, не подходящие для учебной леммы (полный список исключений — в
`data/turkish-words.meta.json`, поле `selection.excludedLemmas`).

Для каждой леммы проектом добавлены:

- `id` — порядковый номер по частотности (1–500);
- `ru` — краткий русский перевод;
- `category` — часть речи или функция слова (существительное, глагол, прилагательное,
  наречие, местоимение, союз, послелог, частица, вопрос, числительное, связка,
  междометие);
- `example_tr` и `example_ru` — короткий пример на турецком и его перевод.

Порядок слов и частотность взяты из списка Shiberu; переводы, категории и примеры
составлены для проекта. База Lale распространяется на условиях **CC BY-SA 4.0** как
производная от списка Shiberu. При переиспользовании указывайте автора исходного списка
и сохраняйте ту же лицензию.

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
Исходные строки для сборки лежат в `data/turkish-words.source.psv`
(5 полей через `|`: `tr|ru|category|example_tr|example_ru`). Скрипт проверяет
количество строк, порядок и совпадение лемм с частотным списком, уникальность слов и
переводов, категории, наличие знаков препинания и кириллицы, после чего записывает
`data/turkish-words.json` и `data/turkish-words.meta.json`.
