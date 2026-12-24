// Сборка data/turkish-words.json из отобранных вручную строк и частотного списка Shiberu.
//
// Использование:
//   node scripts/build-words.mjs
//   node scripts/build-words.mjs --source "C:\path\to\tr-frequency-2026.tsv"
//
// Без --source файл частотного списка скачивается с сайта Shiberu.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_PSV = path.join(ROOT, "data", "turkish-words.source.psv");
const OUTPUT_JSON = path.join(ROOT, "data", "turkish-words.json");
const OUTPUT_META = path.join(ROOT, "data", "turkish-words.meta.json");
const SOURCE_URL = "https://shiberu.app/data/frequency/tr-frequency-2026.tsv";
const SOURCE_LICENSE = "CC BY-SA 4.0";
const SOURCE_PAGE = "https://www.shiberu.app/turkish-frequency-list";

// Слова из верхушки списка, которые не попадают в учебную базу:
// имена собственные и аббревиатуры, дубли словоформ (da/de, mı/mi/mu),
// а также спорные леммы из разбора исходного корпуса.
const EXCLUDED_LEMMAS = [
  "türkiye",
  "türk",
  "istanbul",
  "allah",
  "avrupa",
  "abd",
  "ankara",
  "dr",
  "ali",
  "cumhuriyet",
  "anadolu",
  "tanrı",
  "islam",
  "da",
  "mı",
  "mu",
  "ora",
  "ara",
  "üremek",
  "araştır",
  "tarihi",
  "merkezi",
  "hala",
  "saye",
  "in",
  "tl",
];

const ALLOWED_CATEGORIES = [
  "глагол",
  "существительное",
  "прилагательное",
  "наречие",
  "местоимение",
  "вопрос",
  "связка",
  "союз",
  "частица",
  "послелог",
  "числительное",
  "междометие",
];

const REQUIRED_FIELDS = ["tr", "ru", "category", "example_tr", "example_ru"];
const LIMIT = 500;

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const index = argv.indexOf("--source");
  if (index === -1) {
    return { sourceFile: null };
  }
  const sourceFile = argv[index + 1];
  if (!sourceFile) {
    fail("После --source нужен путь к файлу tr-frequency-2026.tsv");
  }
  return { sourceFile: path.resolve(sourceFile) };
}

async function loadFrequencyRows(sourceFile) {
  let raw;
  if (sourceFile) {
    raw = await readFile(sourceFile, "utf8");
  } else {
    const response = await fetch(SOURCE_URL);
    if (!response.ok) {
      fail(`Не удалось скачать частотный список: HTTP ${response.status}`);
    }
    raw = await response.text();
  }

  const rows = raw
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .slice(1)
    .filter(Boolean)
    .map((line) => {
      const [rank, lemma, perMillion] = line.split("\t");
      return {
        rank: Number(rank),
        lemma: lemma?.trim() ?? "",
        perMillion: Number(perMillion),
      };
    });

  if (rows.length < 1000 || rows.some((row) => !row.lemma || !Number.isFinite(row.perMillion))) {
    fail("Частотный список повреждён или имеет неожиданный формат");
  }

  return rows;
}

function buildExpectedLemmas(rows) {
  const excluded = new Set(EXCLUDED_LEMMAS);
  const missing = EXCLUDED_LEMMAS.filter(
    (lemma) => !rows.some((row) => row.lemma.toLocaleLowerCase("tr") === lemma),
  );
  if (missing.length > 0) {
    fail(`В исходном списке не найдены исключённые леммы: ${missing.join(", ")}`);
  }

  return rows
    .filter((row) => !excluded.has(row.lemma.toLocaleLowerCase("tr")))
    .slice(0, LIMIT);
}

function normalizeText(value) {
  return value.normalize("NFC").replace(/[ \t]+/g, " ").trim();
}

async function main() {
  const { sourceFile } = parseArgs(process.argv.slice(2));
  const rows = await loadFrequencyRows(sourceFile);
  const expected = buildExpectedLemmas(rows);
  const sourcePsv = (await readFile(SOURCE_PSV, "utf8")).replace(/^\uFEFF/, "");
  const lines = sourcePsv.split(/\r?\n/).filter((line) => line.trim().length > 0);

  if (lines.length !== LIMIT) {
    fail(`В ${path.relative(ROOT, SOURCE_PSV)} должно быть ${LIMIT} строк, сейчас ${lines.length}`);
  }

  const errors = [];
  const seenTr = new Set();
  const seenRu = new Set();
  const seenExample = new Set();
  const words = [];

  lines.forEach((line, index) => {
    const id = index + 1;
    const cells = line.split("|").map(normalizeText);

    if (cells.length !== REQUIRED_FIELDS.length) {
      errors.push(`строка ${id}: ожидалось 5 полей через «|», получено ${cells.length}`);
      return;
    }

    const [tr, ru, category, exampleTr, exampleRu] = cells;
    const sourceRow = expected[index];

    if (!tr || !ru || !category || !exampleTr || !exampleRu) {
      errors.push(`строка ${id}: есть пустое поле`);
      return;
    }
    if (tr !== sourceRow?.lemma) {
      errors.push(
        `строка ${id}: «${tr}» не совпадает с ожидаемой леммой «${sourceRow?.lemma ?? "—"}» (порядок частотности)`,
      );
    }
    if (!/^[a-zçğıöşüâîû]+$/u.test(tr)) {
      errors.push(`строка ${id}: лемма «${tr}» должна быть в нижнем регистре без пробелов и цифр`);
    }
    if (seenTr.has(tr)) {
      errors.push(`строка ${id}: дубликат слова «${tr}»`);
    }
    if (seenRu.has(ru)) {
      errors.push(`строка ${id}: дубликат перевода «${ru}»`);
    }
    if (seenExample.has(exampleTr)) {
      errors.push(`строка ${id}: дубликат примера «${exampleTr}»`);
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      errors.push(`строка ${id}: неизвестная категория «${category}»`);
    }
    if (exampleTr.length < 6 || exampleTr.length > 90) {
      errors.push(`строка ${id}: пример должен быть коротким (6–90 символов)`);
    }
    if (!/[.!?]$/.test(exampleTr) || !/[.!?]$/.test(exampleRu)) {
      errors.push(`строка ${id}: примеры на турецком и русском должны заканчиваться знаком препинания`);
    }
    if (!/[А-ЯЁа-яё]/.test(ru) || !/[А-ЯЁа-яё]/.test(exampleRu)) {
      errors.push(`строка ${id}: русский перевод или перевод примера без кириллицы`);
    }
    if (/[A-Za-z]/.test(ru.replace(/[IVXLC]+/g, ""))) {
      errors.push(`строка ${id}: в русском переводе «${ru}» остались латинские буквы`);
    }
    // В переводах допустимы только русские буквы, пробелы, знаки препинания и цифры.
    if (/[^\p{Script=Cyrillic}\s.,;:!?()«»—–\-\d…]/u.test(ru)) {
      errors.push(`строка ${id}: недопустимые символы в переводе «${ru}»`);
    }

    seenTr.add(tr);
    seenRu.add(ru);
    seenExample.add(exampleTr);

    words.push({
      id,
      tr,
      ru,
      category,
      example_tr: exampleTr,
      example_ru: exampleRu,
    });
  });

  if (errors.length > 0) {
    fail(`Найдены ошибки:\n  - ${errors.join("\n  - ")}`);
  }

  if (new Set(words.map((word) => word.id)).size !== LIMIT) {
    fail("Нарушена уникальность id");
  }

  const totalPerMillion = expected.reduce((sum, row) => sum + row.perMillion, 0);
  const coveragePercent = (count) =>
    Number(
      (
        expected
          .slice(0, count)
          .reduce((sum, row) => sum + row.perMillion, 0) /
        10000
      ).toFixed(1),
    );

  const categoryCounts = words.reduce((acc, word) => {
    acc[word.category] = (acc[word.category] ?? 0) + 1;
    return acc;
  }, {});

  const meta = {
    source: {
      name: "Shiberu Turkish Word Frequency List 2026",
      url: SOURCE_PAGE,
      file: SOURCE_URL,
      license: SOURCE_LICENSE,
      fileLicense: "https://shiberu.app/data/frequency/LICENSE-CC-BY-SA-4.0.txt",
      description:
        "80 000 лемматизированных турецких слов; корпус собран из веб-страниц, субтитров, YouTube и Википедии.",
    },
    wordCount: words.length,
    selection: {
      firstId: 1,
      lastId: words.length,
      lastSourceRank: expected[expected.length - 1].rank,
      lastSourceLemma: expected[expected.length - 1].lemma,
      excludedLemmas: EXCLUDED_LEMMAS,
    },
    coveragePercent: {
      top50: coveragePercent(50),
      top100: coveragePercent(100),
      top300: coveragePercent(300),
      all: coveragePercent(words.length),
    },
    categoryCounts,
    totalPerMillion: Number(totalPerMillion.toFixed(1)),
    translationsAndExamples:
      "Русские переводы, категории и примеры подготовлены для проекта; отбор лемм и проверки выполняет scripts/build-words.mjs и юнит-тесты.",
  };

  await writeFile(OUTPUT_JSON, `${JSON.stringify(words, null, 2)}\n`, "utf8");
  await writeFile(OUTPUT_META, `${JSON.stringify(meta, null, 2)}\n`, "utf8");

  console.log(`✔ ${words.length} слов записано в ${path.relative(ROOT, OUTPUT_JSON)}`);
  console.log(
    `✔ Покрытие корпуса: топ-50 — ${meta.coveragePercent.top50}%, топ-100 — ${meta.coveragePercent.top100}%, топ-300 — ${meta.coveragePercent.top300}%, все 500 — ${meta.coveragePercent.all}%`,
  );
  console.log(`✔ Последняя лемма — «${meta.selection.lastSourceLemma}» (ранг ${meta.selection.lastSourceRank})`);
  console.log("✔ Категории:", JSON.stringify(categoryCounts));
}

await main();
