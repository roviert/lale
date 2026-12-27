import { describe, expect, it } from "vitest";

import {
  ALPHABET_BY_ID,
  ALPHABET_CONSONANTS,
  ALPHABET_KIND_META,
  ALPHABET_LETTERS,
  ALPHABET_NOTES,
  ALPHABET_TOTAL,
  ALPHABET_VOWELS,
} from "@/data/alphabet";

const EXPECTED_LETTERS = [
  ["A", "a", "a"],
  ["B", "b", "b"],
  ["C", "c", "c"],
  ["Ç", "ç", "c-cedilla"],
  ["D", "d", "d"],
  ["E", "e", "e"],
  ["F", "f", "f"],
  ["G", "g", "g"],
  ["Ğ", "ğ", "g-breve"],
  ["H", "h", "h"],
  ["I", "ı", "i-dotless"],
  ["İ", "i", "i-dotted"],
  ["J", "j", "j"],
  ["K", "k", "k"],
  ["L", "l", "l"],
  ["M", "m", "m"],
  ["N", "n", "n"],
  ["O", "o", "o"],
  ["Ö", "ö", "o-umlaut"],
  ["P", "p", "p"],
  ["R", "r", "r"],
  ["S", "s", "s"],
  ["Ş", "ş", "s-cedilla"],
  ["T", "t", "t"],
  ["U", "u", "u"],
  ["Ü", "ü", "u-umlaut"],
  ["V", "v", "v"],
  ["Y", "y", "y"],
  ["Z", "z", "z"],
] as const;

const EXPECTED_VOWELS = ["a", "e", "ı", "i", "o", "ö", "u", "ü"] as const;

describe("data/alphabet.ts — турецкая азбука", () => {
  it("содержит 29 букв в официальном порядке и без Q, W, X", () => {
    expect(ALPHABET_TOTAL).toBe(29);
    expect(ALPHABET_LETTERS).toHaveLength(29);
    expect(
      ALPHABET_LETTERS.map((letter) => [letter.upper, letter.lower, letter.id]),
    ).toEqual(EXPECTED_LETTERS.map((entry) => [...entry]));

    const alphabet = ALPHABET_LETTERS.map(
      (letter) => `${letter.upper}${letter.lower}`,
    ).join("");

    for (const absent of ["Q", "W", "X", "q", "w", "x"]) {
      expect(alphabet).not.toContain(absent);
    }
  });

  it("делит буквы на 8 гласных и 21 согласную", () => {
    expect(ALPHABET_VOWELS.map((letter) => letter.lower)).toEqual([
      ...EXPECTED_VOWELS,
    ]);
    expect(ALPHABET_VOWELS).toHaveLength(8);
    expect(ALPHABET_CONSONANTS).toHaveLength(21);

    for (const letter of ALPHABET_LETTERS) {
      expect(ALPHABET_KIND_META[letter.kind].label.length).toBeGreaterThan(0);
      expect(ALPHABET_KIND_META[letter.kind].tone.length).toBeGreaterThan(0);
    }
  });

  it("индексирует буквы по ASCII-id и не допускает дублей", () => {
    expect(ALPHABET_BY_ID.size).toBe(29);

    for (const letter of ALPHABET_LETTERS) {
      expect(letter.id).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
      expect(ALPHABET_BY_ID.get(letter.id)).toBe(letter);
    }

    expect(ALPHABET_BY_ID.get("c-cedilla")?.upper).toBe("Ç");
    expect(ALPHABET_BY_ID.get("g-breve")?.lower).toBe("ğ");
    expect(ALPHABET_BY_ID.get("i-dotless")).toMatchObject({
      upper: "I",
      lower: "ı",
    });
    expect(ALPHABET_BY_ID.get("i-dotted")).toMatchObject({
      upper: "İ",
      lower: "i",
    });
    expect(ALPHABET_BY_ID.get("o-umlaut")?.lower).toBe("ö");
    expect(ALPHABET_BY_ID.get("s-cedilla")?.lower).toBe("ş");
    expect(ALPHABET_BY_ID.get("u-umlaut")?.lower).toBe("ü");
  });

  it("у каждой буквы есть название, подсказка, объяснение и живой пример", () => {
    const examples = new Set<string>();

    for (const letter of ALPHABET_LETTERS) {
      for (const value of [
        letter.name,
        letter.speak,
        letter.soundRu,
        letter.description,
        letter.exampleTr,
        letter.exampleRu,
      ]) {
        expect(value.trim().length, `${letter.id}: пустое поле`).toBeGreaterThan(
          0,
        );
        expect(value).toBe(value.normalize("NFC"));
      }

      expect(letter.description, letter.id).toMatch(/[А-Яа-яЁё]/);
      expect(letter.description.length, letter.id).toBeGreaterThan(25);
      expect(letter.exampleRu, letter.id).toMatch(/[А-Яа-яЁё]/);
      expect(letter.exampleTr, letter.id).toMatch(/^[a-zçğıöşü]+$/u);
      expect(letter.exampleTr, `${letter.id}: пример без буквы`).toContain(
        letter.lower,
      );
      expect(letter.speak, letter.id).toBe(
        letter.speak.toLocaleLowerCase("tr"),
      );

      expect(examples.has(letter.exampleTr), letter.exampleTr).toBe(false);
      examples.add(letter.exampleTr);
    }

    expect(ALPHABET_BY_ID.get("g-breve")).toMatchObject({
      name: "yumuşak ge",
      speak: "yumuşak ge",
    });
    expect(ALPHABET_BY_ID.get("c")?.description).toContain("дж");
    expect(ALPHABET_BY_ID.get("c-cedilla")?.description).toContain("ч");
    expect(ALPHABET_BY_ID.get("i-dotless")?.description).toContain("ы");
    expect(ALPHABET_BY_ID.get("i-dotted")?.description).toContain("и");
  });

  it("объясняет новичку отличия от кириллицы в заметках", () => {
    expect(ALPHABET_NOTES).toHaveLength(4);

    for (const note of ALPHABET_NOTES) {
      expect(note.title.trim().length).toBeGreaterThan(5);
      expect(note.text.trim().length).toBeGreaterThan(40);
      expect(note.title).toMatch(/[А-Яа-яЁё]/);
      expect(note.text).toMatch(/[А-Яа-яЁё]/);
    }

    const allNotes = ALPHABET_NOTES.map(
      (note) => `${note.title} ${note.text}`,
    ).join(" ");

    for (const keyword of ["Q, W", "İ", "ı", "C", "Ç", "Ş", "Ğ", "Ö", "Ü"]) {
      expect(allNotes).toContain(keyword);
    }
  });
});
