// Генерация готовых MP3-записей турецкого произношения для азбуки, карточек
// тренажёра, первых 500 слов частотного словаря и раздела грамматики. Использует онлайн-синтез
// Microsoft Edge TTS (голос tr-TR-EmelNeural) через пакет node-edge-tts.
//
// Использование:
//   npm run generate:audio
//   npm run generate:audio -- --only=alphabet
//   npm run generate:audio -- --only=cards --force
//   npm run generate:audio -- --only=vocab --concurrency=6
//   npm run generate:audio -- --only=grammar --concurrency=6
//   npm run generate:audio -- --voice=tr-TR-AhmetNeural --force
//
// Без --force уже существующие корректные MP3 пропускаются.
import { readFile, rename, rm, mkdir } from "node:fs/promises";
import { readdirSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { EdgeTTS } from "node-edge-tts";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AUDIO_ROOT = path.join(ROOT, "public", "audio", "tr");
const CARDS_SOURCE = path.join(ROOT, "data", "cards.ts");
const ALPHABET_SOURCE = path.join(ROOT, "data", "alphabet.ts");
const GRAMMAR_SOURCE = path.join(ROOT, "data", "grammar.ts");
const WORDS_SOURCE = path.join(ROOT, "data", "turkish-words.json");

const KINDS = ["alphabet", "cards", "vocab", "grammar"];
const DEFAULT_VOICE = "tr-TR-EmelNeural";
const DEFAULT_CONCURRENCY = 3;
const ATTEMPTS = 5;
const MAX_RATE_LIMIT_RETRIES = 40;
const MIN_MP3_BYTES = 500;
const THROTTLE_MS = 100;

const args = process.argv.slice(2);

function getArg(name) {
  const prefix = `--${name}=`;
  const withEquals = args.find((arg) => arg.startsWith(prefix));

  if (withEquals) {
    return withEquals.slice(prefix.length);
  }

  const index = args.indexOf(`--${name}`);
  const next = index >= 0 ? args[index + 1] : undefined;

  return next && !next.startsWith("--") ? next : null;
}

const only = getArg("only");
const voice = getArg("voice") ?? DEFAULT_VOICE;
const force = args.includes("--force");
const concurrency = Math.max(
  1,
  Math.min(8, Number(getArg("concurrency") ?? DEFAULT_CONCURRENCY) || DEFAULT_CONCURRENCY),
);

if (args.includes("--help") || args.includes("-h")) {
  console.log(`Генерация озвучки Lale.

  --only=alphabet|cards|vocab|grammar  собрать только один раздел
  --force                      перезаписать существующие файлы
  --concurrency=3              параллельных запросов (1..8)
  --voice=tr-TR-EmelNeural      голос Edge TTS (например, tr-TR-AhmetNeural)

Файлы складываются в public/audio/tr/.`);
  process.exit(0);
}

if (only && !KINDS.includes(only)) {
  console.error(`Неизвестный --only=${only}. Допустимо: ${KINDS.join(", ")}.`);
  process.exit(1);
}

function isMp3Buffer(buffer) {
  if (buffer.length < MIN_MP3_BYTES) {
    return false;
  }

  if (buffer.subarray(0, 3).toString("latin1") === "ID3") {
    return true;
  }

  // Синхрослово MPEG-аудиокадра: 11 единичных бит в начале.
  return buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
}

function isValidMp3(filePath) {
  try {
    return isMp3Buffer(readFileSync(filePath));
  } catch {
    return false;
  }
}

async function importTs(modulePath) {
  const source = await readFile(modulePath, "utf8");
  const { outputText, diagnostics } = ts.transpileModule(source, {
    fileName: modulePath,
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });

  if (diagnostics && diagnostics.length > 0) {
    const messages = diagnostics
      .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"))
      .join("\n");
    throw new Error(`Не удалось скомпилировать ${modulePath}:\n${messages}`);
  }

  const dataUrl = `data:text/javascript;base64,${Buffer.from(outputText, "utf8").toString("base64")}`;
  return import(dataUrl);
}

function normalizeText(text) {
  return String(text).replace(/\s+/g, " ").trim().normalize("NFC");
}

async function buildTasks() {
  const [cardsModule, alphabetModule, grammarModule, wordsRaw] = await Promise.all([
    importTs(CARDS_SOURCE),
    importTs(ALPHABET_SOURCE),
    importTs(GRAMMAR_SOURCE),
    readFile(WORDS_SOURCE, "utf8"),
  ]);
  const words = JSON.parse(wordsRaw);
  const tasks = [];

  if (!only || only === "grammar") {
    for (const item of grammarModule.getGrammarAudioManifest()) {
      tasks.push({
        kind: "grammar",
        id: item.out,
        out: item.out,
        text: normalizeText(item.text),
        rate: item.rate,
      });
    }
  }

  if (!only || only === "alphabet") {
    for (const letter of alphabetModule.ALPHABET_LETTERS) {
      tasks.push({
        kind: "alphabet",
        id: letter.id,
        out: `alphabet/letters/${letter.id}.mp3`,
        text: normalizeText(letter.speak),
        rate: "-14%",
      });
      tasks.push({
        kind: "alphabet",
        id: letter.id,
        out: `alphabet/examples/${letter.id}.mp3`,
        text: normalizeText(letter.exampleTr),
        rate: "-10%",
      });
    }
  }

  if (!only || only === "cards") {
    for (const card of cardsModule.CARDS) {
      tasks.push({
        kind: "cards",
        id: card.id,
        out: `cards/words/${card.id}.mp3`,
        text: normalizeText(card.turkish),
        rate: "-10%",
      });
      tasks.push({
        kind: "cards",
        id: card.id,
        out: `cards/examples/${card.id}.mp3`,
        text: normalizeText(card.example),
        rate: "-6%",
      });
    }
  }

  if (!only || only === "vocab") {
    for (const word of words) {
      // Записанные MP3 есть только у первых 500 слов ручной базы с примерами.
      if (word.id > 500 || !word.example_tr) continue;
      tasks.push({
        kind: "vocab",
        id: word.id,
        out: `vocab/words/${word.id}.mp3`,
        text: normalizeText(word.tr),
        rate: "-10%",
      });
      tasks.push({
        kind: "vocab",
        id: word.id,
        out: `vocab/examples/${word.id}.mp3`,
        text: normalizeText(word.example_tr),
        rate: "-6%",
      });
    }
  }

  return tasks;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function synthesizeOnce(task) {
  const destination = path.join(AUDIO_ROOT, task.out);
  await mkdir(path.dirname(destination), { recursive: true });

  const tempFile = `${destination}.tmp-${process.pid}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
  const tts = new EdgeTTS({
    voice,
    lang: "tr-TR",
    rate: task.rate,
    pitch: "+0Hz",
    volume: "+0%",
    timeout: 25_000,
  });

  try {
    await tts.ttsPromise(task.text, tempFile);
    const generated = await readFile(tempFile);

    if (!isMp3Buffer(generated)) {
      throw new Error(`получен некорректный MP3 (${generated.length} байт)`);
    }

    await rm(destination, { force: true });
    await rename(tempFile, destination);
  } finally {
    await rm(tempFile, { force: true }).catch(() => {});
  }
}

// Онлайн-синтез периодически отвечает 429 при всплеске запросов. Такие ответы
// не считаются отдельной ошибкой: запрос повторяется после короткой паузы
// со случайным разбросом, чтобы потоки не били в сервер синхронно.
let cooldownUntil = 0;

function isRateLimitError(error) {
  return /429|too many|rate.?limit/i.test(String(error?.message ?? error));
}

function randomBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

async function waitForCooldown() {
  const remaining = cooldownUntil - Date.now();

  if (remaining > 0) {
    await delay(remaining);
  }
}

async function synthesizeWithRetry(task) {
  let lastError;
  let attempt = 0;
  let rateLimitHits = 0;

  while (attempt < ATTEMPTS) {
    await waitForCooldown();

    try {
      await synthesizeOnce(task);
      await delay(THROTTLE_MS + randomBetween(0, 120));
      return;
    } catch (error) {
      lastError = error;

      if (isRateLimitError(error) && rateLimitHits < MAX_RATE_LIMIT_RETRIES) {
        rateLimitHits += 1;
        const pause = Math.min(4_000, 350 * rateLimitHits) + randomBetween(150, 650);
        cooldownUntil = Math.max(cooldownUntil, Date.now() + pause);
        continue;
      }

      attempt += 1;

      if (attempt < ATTEMPTS) {
        await delay(
          Math.min(20_000, 800 * attempt ** 2) + randomBetween(100, 700),
        );
      }
    }
  }

  throw lastError;
}

async function runPool(items, limit, worker) {
  let nextIndex = 0;

  async function run() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      await worker(items[index], index);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => run()),
  );
}

const tasks = await buildTasks();
const pending = [];
let skipped = 0;

// Подчищаем временные файлы, оставшиеся от прерванного запуска.
if (existsSync(AUDIO_ROOT)) {
  for (const entry of readdirSync(AUDIO_ROOT, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (entry.isFile() && entry.name.includes(".tmp-")) {
      await rm(path.join(entry.parentPath ?? entry.path, entry.name), {
        force: true,
      }).catch(() => {});
    }
  }
}

for (const task of tasks) {
  if (!force && isValidMp3(path.join(AUDIO_ROOT, task.out))) {
    skipped += 1;
  } else {
    pending.push(task);
  }
}

console.log(
  `Озвучка Lale: всего ${tasks.length}, уже готово ${skipped}, к генерации ${pending.length}.`,
);
console.log(`Голос: ${voice}, потоков: ${concurrency}, папка: public/audio/tr`);

if (pending.length === 0) {
  console.log("Все файлы на месте — генерировать нечего.");
  process.exit(0);
}

const failures = [];
let completed = 0;

await runPool(pending, concurrency, async (task) => {
  try {
    await synthesizeWithRetry(task);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    failures.push({ out: task.out, text: task.text, message });
    console.error(`Ошибка: ${task.out} — «${task.text}» — ${message}`);
  } finally {
    completed += 1;

    if (completed % 25 === 0 || completed === pending.length) {
      console.log(`Готово ${completed} из ${pending.length}`);
    }
  }
});

if (failures.length > 0) {
  console.error(
    `\nНе удалось сгенерировать ${failures.length} файлов. Перезапустите команду — готовые файлы будут пропущены.`,
  );
  process.exit(1);
}

console.log("\nГотово. Проверьте размер папки public/audio/tr.");

// Небольшая самопроверка: все ожидаемые файлы на месте и корректны.
const missing = tasks.filter(
  (task) => !existsSync(path.join(AUDIO_ROOT, task.out)) || !isValidMp3(path.join(AUDIO_ROOT, task.out)),
);

if (missing.length > 0) {
  console.error(`Самопроверка не пройдена: отсутствует или повреждено ${missing.length} файлов.`);
  process.exit(1);
}

console.log(`Самопроверка пройдена: ${tasks.length} файлов на месте.`);
