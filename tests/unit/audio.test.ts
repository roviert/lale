import {
  closeSync,
  existsSync,
  openSync,
  readSync,
  readdirSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { ALPHABET_LETTERS } from "@/data/alphabet";
import { CARDS } from "@/data/cards";
import { getGrammarAudioManifest } from "@/data/grammar";
import {
  AUDIO_BASE_PATH,
  VOCAB_RECORDED_AUDIO_MAX_ID,
  alphabetExampleAudioSrc,
  alphabetLetterAudioSrc,
  cardExampleAudioSrc,
  cardWordAudioSrc,
  grammarExampleAudioSrc,
  grammarFormAudioSrc,
  vocabExampleAudioSrc,
  vocabWordAudioSrc,
} from "@/lib/audio";
import { getTurkishVoice, pickTurkishVoice } from "@/lib/speech";
import { VOCAB_WORDS } from "@/lib/vocab";

const PUBLIC_DIR = fileURLToPath(new URL("../../public", import.meta.url));
const AUDIO_ROOT = path.join(PUBLIC_DIR, "audio", "tr");
const MIN_MP3_BYTES = 500;
const GRAMMAR_MANIFEST = getGrammarAudioManifest();
const RECORDED_VOCAB_WORDS = VOCAB_WORDS.filter(
  (word) => word.id <= VOCAB_RECORDED_AUDIO_MAX_ID,
);
const EXPECTED_MP3_COUNT =
  (ALPHABET_LETTERS.length + CARDS.length + RECORDED_VOCAB_WORDS.length) * 2 +
  GRAMMAR_MANIFEST.length;

function publicFile(src: string): string {
  return path.join(PUBLIC_DIR, ...src.split("/").filter(Boolean));
}

function readHeader(filePath: string): Buffer {
  const descriptor = openSync(filePath, "r");

  try {
    const buffer = Buffer.alloc(4);
    const bytesRead = readSync(descriptor, buffer, 0, 4, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    closeSync(descriptor);
  }
}

function isMp3Header(header: Buffer): boolean {
  if (header.subarray(0, 3).toString("latin1") === "ID3") {
    return true;
  }

  return header[0] === 0xff && ((header[1] ?? 0) & 0xe0) === 0xe0;
}

describe("lib/audio.ts — пути к озвучке", () => {
  it("строит пути для всех восьми видов записей", () => {
    expect(AUDIO_BASE_PATH).toBe("/audio/tr");
    expect(grammarFormAudioSrc("yapmak-past-0")).toBe(
      "/audio/tr/grammar/forms/yapmak-past-0.mp3",
    );
    expect(grammarExampleAudioSrc("yapmak-past")).toBe(
      "/audio/tr/grammar/examples/yapmak-past.mp3",
    );
    expect(vocabWordAudioSrc(1)).toBe("/audio/tr/vocab/words/1.mp3");
    expect(vocabExampleAudioSrc(500)).toBe("/audio/tr/vocab/examples/500.mp3");
    expect(cardWordAudioSrc("cafe-cay")).toBe(
      "/audio/tr/cards/words/cafe-cay.mp3",
    );
    expect(cardExampleAudioSrc("greetings-merhaba")).toBe(
      "/audio/tr/cards/examples/greetings-merhaba.mp3",
    );
    expect(alphabetLetterAudioSrc("c-cedilla")).toBe(
      "/audio/tr/alphabet/letters/c-cedilla.mp3",
    );
    expect(alphabetExampleAudioSrc("i-dotless")).toBe(
      "/audio/tr/alphabet/examples/i-dotless.mp3",
    );
  });

  it("экранирует идентификаторы в пути", () => {
    expect(cardWordAudioSrc("a b/c")).toBe("/audio/tr/cards/words/a%20b%2Fc.mp3");
  });
});

describe("готовые MP3 для азбуки, карточек, словаря и грамматики", () => {
  it("записанные MP3 есть у первых 500 слов словаря и их примеров", () => {
    expect(VOCAB_RECORDED_AUDIO_MAX_ID).toBe(500);
    expect(RECORDED_VOCAB_WORDS).toHaveLength(500);
    expect(RECORDED_VOCAB_WORDS.every((word) => word.example_tr)).toBe(true);
    expect(
      VOCAB_WORDS.filter((word) => word.id > VOCAB_RECORDED_AUDIO_MAX_ID).every(
        (word) => !word.example_tr,
      ),
    ).toBe(true);
  });

  it("каждая турецкая буква, слово и пример имеют корректный MP3", () => {
    const expected: string[] = [];

    for (const letter of ALPHABET_LETTERS) {
      expected.push(alphabetLetterAudioSrc(letter.id));
      expected.push(alphabetExampleAudioSrc(letter.id));
    }

    for (const card of CARDS) {
      expected.push(cardWordAudioSrc(card.id));
      expected.push(cardExampleAudioSrc(card.id));
    }

    for (const word of RECORDED_VOCAB_WORDS) {
      expected.push(vocabWordAudioSrc(word.id));
      expected.push(vocabExampleAudioSrc(word.id));
    }

    for (const item of GRAMMAR_MANIFEST) {
      expected.push(`${AUDIO_BASE_PATH}/${item.out}`);
    }

    expect(expected).toHaveLength(EXPECTED_MP3_COUNT);
    expect(new Set(expected).size).toBe(EXPECTED_MP3_COUNT);

    const problems: string[] = [];

    for (const src of expected) {
      const filePath = publicFile(src);

      if (!existsSync(filePath)) {
        problems.push(`${src}: файл отсутствует`);
        continue;
      }

      const size = statSync(filePath).size;

      if (size < MIN_MP3_BYTES) {
        problems.push(`${src}: слишком маленький файл (${size} байт)`);
        continue;
      }

      if (!isMp3Header(readHeader(filePath))) {
        problems.push(`${src}: не похоже на MP3`);
      }
    }

    expect(problems, problems.slice(0, 10).join("\n")).toEqual([]);
  });

  it("в папке public/audio/tr нет лишних файлов и временных остатков", () => {
    const files = readdirSync(AUDIO_ROOT, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();

    expect(files).toHaveLength(EXPECTED_MP3_COUNT);
    expect(files.every((name) => name.endsWith(".mp3"))).toBe(true);
    expect(files.some((name) => name.includes(".tmp-"))).toBe(false);
  });
});

interface FakeVoice {
  name: string;
  lang: string;
  default?: boolean;
  localService?: boolean;
}

describe("lib/speech.ts — выбор турецкого голоса", () => {
  const russian: FakeVoice = {
    name: "Microsoft Irina",
    lang: "ru-RU",
    default: true,
    localService: true,
  };
  const english: FakeVoice = {
    name: "Microsoft Zira",
    lang: "en-US",
    localService: true,
  };

  it("возвращает null, если турецких голосов нет", () => {
    expect(pickTurkishVoice([])).toBeNull();
    expect(pickTurkishVoice([russian, english])).toBeNull();
    expect(
      pickTurkishVoice([{ name: "Ложный", lang: "tt-RU" }]),
    ).toBeNull();
  });

  it("находит турецкий голос и предпочитает tr-TR", () => {
    const trGeneric: FakeVoice = {
      name: "Turkish Generic",
      lang: "tr",
      default: true,
      localService: true,
    };
    const trTurkey: FakeVoice = {
      name: "Microsoft Emel",
      lang: "tr-TR",
      localService: true,
    };

    expect(pickTurkishVoice([russian, trGeneric, trTurkey, english])).toBe(
      trTurkey,
    );
    expect(pickTurkishVoice([trGeneric, russian])).toBe(trGeneric);
  });

  it("понимает регистр и подчёркивание в lang", () => {
    const voice: FakeVoice = { name: "Emel", lang: "TR_tr" };
    expect(pickTurkishVoice([russian, voice])).toBe(voice);
  });

  it("при равных условиях предпочитает локальный и стандартный голос", () => {
    const remote: FakeVoice = {
      name: "A Remote",
      lang: "tr-TR",
      localService: false,
      default: false,
    };
    const local: FakeVoice = {
      name: "Z Local",
      lang: "tr-TR",
      localService: true,
      default: false,
    };
    const localDefault: FakeVoice = {
      name: "B Default",
      lang: "tr-TR",
      localService: true,
      default: true,
    };

    expect(pickTurkishVoice([remote, local, localDefault])).toBe(localDefault);
    expect(pickTurkishVoice([remote])).toBe(remote);
  });

  it("не мутирует исходный массив", () => {
    const voices = [english, { name: "Emel", lang: "tr-TR" }, russian];
    const snapshot = [...voices];
    const picked = pickTurkishVoice(voices);

    expect(picked?.name).toBe("Emel");
    expect(voices).toEqual(snapshot);
  });

  it("вне браузера getTurkishVoice возвращает null", async () => {
    expect(typeof window).toBe("undefined");
    await expect(getTurkishVoice(10)).resolves.toBeNull();
  });
});
