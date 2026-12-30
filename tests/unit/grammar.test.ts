import { describe, expect, it } from "vitest";

import {
  GRAMMAR_CASES,
  GRAMMAR_EXAMPLES,
  GRAMMAR_NOUNS,
  GRAMMAR_PERSONS,
  GRAMMAR_PRONOUNS,
  GRAMMAR_TENSES,
  GRAMMAR_VERBS,
  getGrammarAudioManifest,
} from "@/data/grammar";
import {
  grammarExampleAudioSrc,
  grammarFormAudioSrc,
} from "@/lib/audio";

const CYRILLIC_RE = /[А-Яа-яЁё]/;
const TURKISH_FORM_RE = /^[a-zçğıöşüA-ZÇĞİÖŞÜ]+$/;

function byId<T extends { id: string }>(items: readonly T[], id: string): T {
  const found = items.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Не найден элемент ${id}`);
  }
  return found;
}

describe("data/grammar.ts — времена глаголов", () => {
  it("содержит 4 времени, 6 лиц и 10 глаголов с уникальными id", () => {
    expect(GRAMMAR_TENSES.map((tense) => tense.id)).toEqual([
      "past",
      "present",
      "future",
      "habitual",
    ]);
    expect(GRAMMAR_PERSONS).toEqual([
      "ben",
      "sen",
      "o",
      "biz",
      "siz",
      "onlar",
    ]);
    expect(GRAMMAR_VERBS).toHaveLength(10);
    expect(new Set(GRAMMAR_VERBS.map((verb) => verb.id)).size).toBe(
      GRAMMAR_VERBS.length,
    );
    expect(new Set(GRAMMAR_VERBS.map((verb) => verb.infinitive)).size).toBe(
      GRAMMAR_VERBS.length,
    );
  });

  it("у каждого глагола ровно 6 форм в каждом времени, только турецкие слова", () => {
    for (const verb of GRAMMAR_VERBS) {
      expect(verb.meaningRu.length).toBeGreaterThan(0);
      expect(verb.infinitive.endsWith("mak") || verb.infinitive.endsWith("mek")).toBe(
        true,
      );
      expect(TURKISH_FORM_RE.test(verb.infinitive)).toBe(true);

      for (const tense of GRAMMAR_TENSES) {
        const forms = verb.forms[tense.id];
        expect(forms, `${verb.id}.${tense.id}`).toHaveLength(
          GRAMMAR_PERSONS.length,
        );
        for (const form of forms) {
          expect(TURKISH_FORM_RE.test(form), `${verb.id}: ${form}`).toBe(true);
          expect(CYRILLIC_RE.test(form)).toBe(false);
        }
      }
    }
  });

  it("точно передаёт «я сделал / я делаю / я буду делать» и чередования", () => {
    const yapmak = byId(GRAMMAR_VERBS, "yapmak");
    expect(yapmak.forms.past[0]).toBe("yaptım");
    expect(yapmak.forms.present[0]).toBe("yapıyorum");
    expect(yapmak.forms.future[0]).toBe("yapacağım");
    expect(yapmak.forms.habitual[0]).toBe("yaparım");
    expect(yapmak.forms.future[5]).toBe("yapacaklar");
    expect(yapmak.forms.future[1]).toBe("yapacaksın");

    const gitmek = byId(GRAMMAR_VERBS, "gitmek");
    expect(gitmek.forms.past).toEqual([
      "gittim",
      "gittin",
      "gitti",
      "gittik",
      "gittiniz",
      "gittiler",
    ]);
    expect(gitmek.forms.present[0]).toBe("gidiyorum");
    expect(gitmek.forms.future[0]).toBe("gideceğim");
    expect(gitmek.forms.habitual[0]).toBe("giderim");

    const yemek = byId(GRAMMAR_VERBS, "yemek");
    expect(yemek.forms.past[0]).toBe("yedim");
    expect(yemek.forms.present[0]).toBe("yiyorum");
    expect(yemek.forms.future[0]).toBe("yiyeceğim");
    expect(yemek.forms.habitual[0]).toBe("yerim");

    const icmek = byId(GRAMMAR_VERBS, "icmek");
    expect(icmek.forms.past[0]).toBe("içtim");
    expect(icmek.forms.present[0]).toBe("içiyorum");
    expect(icmek.forms.future[0]).toBe("içeceğim");
    expect(icmek.forms.habitual[0]).toBe("içerim");

    const okumak = byId(GRAMMAR_VERBS, "okumak");
    expect(okumak.forms.past[0]).toBe("okudum");
    expect(okumak.forms.present[0]).toBe("okuyorum");
    expect(okumak.forms.future[0]).toBe("okuyacağım");
    expect(okumak.forms.habitual[0]).toBe("okurum");

    expect(byId(GRAMMAR_VERBS, "almak").forms.habitual[0]).toBe("alırım");
    expect(byId(GRAMMAR_VERBS, "konusmak").forms.past[0]).toBe("konuştum");
    expect(byId(GRAMMAR_VERBS, "konusmak").forms.habitual[0]).toBe("konuşurum");
  });

  it("примеры «я сделал / я делаю / я буду делать» турецкие и озвучены", () => {
    expect(GRAMMAR_EXAMPLES.map((item) => item.tenseId)).toEqual([
      "past",
      "present",
      "future",
    ]);
    expect(GRAMMAR_EXAMPLES[0]?.text).toContain("yaptım");
    expect(GRAMMAR_EXAMPLES[1]?.text).toContain("yapıyorum");
    expect(GRAMMAR_EXAMPLES[2]?.text).toContain("yapacağım");
    for (const example of GRAMMAR_EXAMPLES) {
      expect(CYRILLIC_RE.test(example.text)).toBe(false);
      expect(example.textRu.length).toBeGreaterThan(0);
    }
  });
});

describe("data/grammar.ts — склонения существительных и местоимений", () => {
  it("5 падежей с турецкими названиями и вопросами без кириллицы", () => {
    expect(GRAMMAR_CASES.map((item) => item.id)).toEqual([
      "yalin",
      "belirtme",
      "yonelme",
      "bulunma",
      "ayrilma",
    ]);
    for (const grammarCase of GRAMMAR_CASES) {
      expect(grammarCase.labelTr).toMatch(/^Yalın|^Belirtme|^Yönelme|^Bulunma|^Ayrılma/);
      expect(grammarCase.labelTr).not.toMatch(CYRILLIC_RE);
      expect(grammarCase.questionTr).not.toMatch(CYRILLIC_RE);
      expect(grammarCase.questionSpeak).not.toMatch(CYRILLIC_RE);
      expect(grammarCase.questionTr).toContain("?");
    }
  });

  it("12 существительных: начальная форма, 5 форм ед. и 5 мн., только турецкие", () => {
    expect(GRAMMAR_NOUNS).toHaveLength(12);
    expect(new Set(GRAMMAR_NOUNS.map((noun) => noun.id)).size).toBe(
      GRAMMAR_NOUNS.length,
    );

    for (const noun of GRAMMAR_NOUNS) {
      expect(noun.singular).toHaveLength(GRAMMAR_CASES.length);
      expect(noun.plural).toHaveLength(GRAMMAR_CASES.length);
      expect(noun.singular[0]).toBe(noun.word);
      for (const form of [...noun.singular, ...noun.plural]) {
        expect(TURKISH_FORM_RE.test(form), `${noun.id}: ${form}`).toBe(true);
      }
    }
  });

  it("проверяет смягчение согласных, буферную y и гармонию гласных", () => {
    const kitap = byId(GRAMMAR_NOUNS, "kitap");
    expect(kitap.singular).toEqual([
      "kitap",
      "kitabı",
      "kitaba",
      "kitapta",
      "kitaptan",
    ]);
    expect(kitap.plural).toEqual([
      "kitaplar",
      "kitapları",
      "kitaplara",
      "kitaplarda",
      "kitaplardan",
    ]);

    expect(byId(GRAMMAR_NOUNS, "cocuk").singular).toEqual([
      "çocuk",
      "çocuğu",
      "çocuğa",
      "çocukta",
      "çocuktan",
    ]);
    expect(byId(GRAMMAR_NOUNS, "araba").singular).toEqual([
      "araba",
      "arabayı",
      "arabaya",
      "arabada",
      "arabadan",
    ]);
    expect(byId(GRAMMAR_NOUNS, "su").singular).toEqual([
      "su",
      "suyu",
      "suya",
      "suda",
      "sudan",
    ]);
    expect(byId(GRAMMAR_NOUNS, "arkadas").singular).toEqual([
      "arkadaş",
      "arkadaşı",
      "arkadaşa",
      "arkadaşta",
      "arkadaştan",
    ]);
    expect(byId(GRAMMAR_NOUNS, "kapi").singular).toEqual([
      "kapı",
      "kapıyı",
      "kapıya",
      "kapıda",
      "kapıdan",
    ]);
  });

  it("8 местоимений с особыми формами bana, onu, bunu, şunu", () => {
    expect(GRAMMAR_PRONOUNS).toHaveLength(8);
    for (const pronoun of GRAMMAR_PRONOUNS) {
      expect(pronoun.forms).toHaveLength(GRAMMAR_CASES.length);
      expect(pronoun.forms[0]).toBe(pronoun.word);
      for (const form of pronoun.forms) {
        expect(TURKISH_FORM_RE.test(form), `${pronoun.id}: ${form}`).toBe(true);
      }
    }

    expect(byId(GRAMMAR_PRONOUNS, "ben").forms).toEqual([
      "ben",
      "beni",
      "bana",
      "bende",
      "benden",
    ]);
    expect(byId(GRAMMAR_PRONOUNS, "sen").forms).toEqual([
      "sen",
      "seni",
      "sana",
      "sende",
      "senden",
    ]);
    expect(byId(GRAMMAR_PRONOUNS, "o").forms).toEqual([
      "o",
      "onu",
      "ona",
      "onda",
      "ondan",
    ]);
    expect(byId(GRAMMAR_PRONOUNS, "bu").forms).toEqual([
      "bu",
      "bunu",
      "buna",
      "bunda",
      "bundan",
    ]);
    expect(byId(GRAMMAR_PRONOUNS, "su").forms).toEqual([
      "şu",
      "şunu",
      "şuna",
      "şunda",
      "şundan",
    ]);
  });
});

describe("грамматика — манифест озвучки", () => {
  it("содержит 405 форм и вопросов и 3 примера с уникальными путями и текстом", () => {
    const manifest = getGrammarAudioManifest();
    const forms = manifest.filter((item) => item.kind === "form");
    const examples = manifest.filter((item) => item.kind === "example");

    expect(forms).toHaveLength(240 + 120 + 40 + 5);
    expect(examples).toHaveLength(3);
    expect(manifest).toHaveLength(408);
    expect(new Set(manifest.map((item) => item.out)).size).toBe(manifest.length);

    const texts = new Set<string>();
    for (const item of manifest) {
      expect(item.out.startsWith("grammar/")).toBe(true);
      expect(item.out.endsWith(".mp3")).toBe(true);
      expect(CYRILLIC_RE.test(item.text)).toBe(false);

      if (item.kind === "example") {
        const example = GRAMMAR_EXAMPLES.find(
          (candidate) =>
            grammarExampleAudioSrc(candidate.id) === `/audio/tr/${item.out}`,
        );
        expect(example?.text).toBe(item.text);
      } else {
        const idFromPath = item.out.replace(/^grammar\/forms\//, "").replace(/\.mp3$/, "");
        expect(grammarFormAudioSrc(idFromPath)).toBe(`/audio/tr/${item.out}`);
      }
      texts.add(item.text);
    }
    expect(texts.size).toBeGreaterThan(350);
  });
});
