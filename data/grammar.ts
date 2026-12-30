// Грамматический раздел Lale: спряжение глаголов и склонения.
// В таблицах показываются только турецкие формы и турецкие названия/вопросы падежей.
// Русские строки здесь — только короткие подсказки интерфейса.
// Файл намеренно без импортов: scripts/generate-audio.mjs загружает его напрямую.

export const GRAMMAR_PERSONS = ["ben", "sen", "o", "biz", "siz", "onlar"] as const;

export const GRAMMAR_TENSES = [
  {
    id: "past",
    labelTr: "di'li geçmiş",
    labelRu: "прошедшее · я сделал",
    hintRu: "Суффикс -dı/-di/-du/-dü (после глухой согласной -tı/-ti/-tu/-tü) и личные окончания.",
  },
  {
    id: "present",
    labelTr: "şimdiki zaman",
    labelRu: "настоящее · я делаю сейчас",
    hintRu: "Суффикс -ıyor/-iyor/-uyor/-üyor и личные окончания. Действие идёт в момент речи.",
  },
  {
    id: "future",
    labelTr: "gelecek zaman",
    labelRu: "будущее · я буду делать",
    hintRu: "Суффикс -acak/-ecek и личные окончания; перед гласной k переходит в ğ (yapacağım).",
  },
  {
    id: "habitual",
    labelTr: "geniş zaman",
    labelRu: "обычно · я делаю регулярно",
    hintRu: "Широкое время на -ar/-er (и -ır/-ir/-ur/-ür): привычки и повторяющиеся действия.",
  },
] as const;

export type GrammarTenseId = (typeof GRAMMAR_TENSES)[number]["id"];

export interface GrammarVerb {
  id: string;
  infinitive: string;
  meaningRu: string;
  forms: Record<GrammarTenseId, readonly string[]>;
}

export const GRAMMAR_VERBS: readonly GrammarVerb[] = [
  {
    id: "yapmak",
    infinitive: "yapmak",
    meaningRu: "делать",
    forms: {
      past: ["yaptım", "yaptın", "yaptı", "yaptık", "yaptınız", "yaptılar"],
      present: [
        "yapıyorum",
        "yapıyorsun",
        "yapıyor",
        "yapıyoruz",
        "yapıyorsunuz",
        "yapıyorlar",
      ],
      future: [
        "yapacağım",
        "yapacaksın",
        "yapacak",
        "yapacağız",
        "yapacaksınız",
        "yapacaklar",
      ],
      habitual: ["yaparım", "yaparsın", "yapar", "yaparız", "yaparsınız", "yaparlar"],
    },
  },
  {
    id: "gitmek",
    infinitive: "gitmek",
    meaningRu: "идти, ехать",
    forms: {
      past: ["gittim", "gittin", "gitti", "gittik", "gittiniz", "gittiler"],
      present: [
        "gidiyorum",
        "gidiyorsun",
        "gidiyor",
        "gidiyoruz",
        "gidiyorsunuz",
        "gidiyorlar",
      ],
      future: [
        "gideceğim",
        "gideceksin",
        "gidecek",
        "gideceğiz",
        "gideceksiniz",
        "gidecekler",
      ],
      habitual: [
        "giderim",
        "gidersin",
        "gider",
        "gideriz",
        "gidersiniz",
        "giderler",
      ],
    },
  },
  {
    id: "gelmek",
    infinitive: "gelmek",
    meaningRu: "приходить",
    forms: {
      past: ["geldim", "geldin", "geldi", "geldik", "geldiniz", "geldiler"],
      present: [
        "geliyorum",
        "geliyorsun",
        "geliyor",
        "geliyoruz",
        "geliyorsunuz",
        "geliyorlar",
      ],
      future: [
        "geleceğim",
        "geleceksin",
        "gelecek",
        "geleceğiz",
        "geleceksiniz",
        "gelecekler",
      ],
      habitual: [
        "gelirim",
        "gelirsin",
        "gelir",
        "geliriz",
        "gelirsiniz",
        "gelirler",
      ],
    },
  },
  {
    id: "almak",
    infinitive: "almak",
    meaningRu: "брать, покупать",
    forms: {
      past: ["aldım", "aldın", "aldı", "aldık", "aldınız", "aldılar"],
      present: [
        "alıyorum",
        "alıyorsun",
        "alıyor",
        "alıyoruz",
        "alıyorsunuz",
        "alıyorlar",
      ],
      future: [
        "alacağım",
        "alacaksın",
        "alacak",
        "alacağız",
        "alacaksınız",
        "alacaklar",
      ],
      habitual: ["alırım", "alırsın", "alır", "alırız", "alırsınız", "alırlar"],
    },
  },
  {
    id: "vermek",
    infinitive: "vermek",
    meaningRu: "давать",
    forms: {
      past: ["verdim", "verdin", "verdi", "verdik", "verdiniz", "verdiler"],
      present: [
        "veriyorum",
        "veriyorsun",
        "veriyor",
        "veriyoruz",
        "veriyorsunuz",
        "veriyorlar",
      ],
      future: [
        "vereceğim",
        "vereceksin",
        "verecek",
        "vereceğiz",
        "vereceksiniz",
        "verecekler",
      ],
      habitual: [
        "veririm",
        "verirsin",
        "verir",
        "veririz",
        "verirsiniz",
        "verirler",
      ],
    },
  },
  {
    id: "icmek",
    infinitive: "içmek",
    meaningRu: "пить",
    forms: {
      past: ["içtim", "içtin", "içti", "içtik", "içtiniz", "içtiler"],
      present: [
        "içiyorum",
        "içiyorsun",
        "içiyor",
        "içiyoruz",
        "içiyorsunuz",
        "içiyorlar",
      ],
      future: [
        "içeceğim",
        "içeceksin",
        "içecek",
        "içeceğiz",
        "içeceksiniz",
        "içecekler",
      ],
      habitual: ["içerim", "içersin", "içer", "içeriz", "içersiniz", "içerler"],
    },
  },
  {
    id: "yemek",
    infinitive: "yemek",
    meaningRu: "есть, кушать",
    forms: {
      past: ["yedim", "yedin", "yedi", "yedik", "yediniz", "yediler"],
      present: [
        "yiyorum",
        "yiyorsun",
        "yiyor",
        "yiyoruz",
        "yiyorsunuz",
        "yiyorlar",
      ],
      future: [
        "yiyeceğim",
        "yiyeceksin",
        "yiyecek",
        "yiyeceğiz",
        "yiyeceksiniz",
        "yiyecekler",
      ],
      habitual: ["yerim", "yersin", "yer", "yeriz", "yersiniz", "yerler"],
    },
  },
  {
    id: "okumak",
    infinitive: "okumak",
    meaningRu: "читать",
    forms: {
      past: ["okudum", "okudun", "okudu", "okuduk", "okudunuz", "okudular"],
      present: [
        "okuyorum",
        "okuyorsun",
        "okuyor",
        "okuyoruz",
        "okuyorsunuz",
        "okuyorlar",
      ],
      future: [
        "okuyacağım",
        "okuyacaksın",
        "okuyacak",
        "okuyacağız",
        "okuyacaksınız",
        "okuyacaklar",
      ],
      habitual: [
        "okurum",
        "okursun",
        "okur",
        "okuruz",
        "okursunuz",
        "okurlar",
      ],
    },
  },
  {
    id: "konusmak",
    infinitive: "konuşmak",
    meaningRu: "говорить, разговаривать",
    forms: {
      past: [
        "konuştum",
        "konuştun",
        "konuştu",
        "konuştuk",
        "konuştunuz",
        "konuştular",
      ],
      present: [
        "konuşuyorum",
        "konuşuyorsun",
        "konuşuyor",
        "konuşuyoruz",
        "konuşuyorsunuz",
        "konuşuyorlar",
      ],
      future: [
        "konuşacağım",
        "konuşacaksın",
        "konuşacak",
        "konuşacağız",
        "konuşacaksınız",
        "konuşacaklar",
      ],
      habitual: [
        "konuşurum",
        "konuşursun",
        "konuşur",
        "konuşuruz",
        "konuşursunuz",
        "konuşurlar",
      ],
    },
  },
  {
    id: "sevmek",
    infinitive: "sevmek",
    meaningRu: "любить",
    forms: {
      past: ["sevdim", "sevdin", "sevdi", "sevdik", "sevdiniz", "sevdiler"],
      present: [
        "seviyorum",
        "seviyorsun",
        "seviyor",
        "seviyoruz",
        "seviyorsunuz",
        "seviyorlar",
      ],
      future: [
        "seveceğim",
        "seveceksin",
        "sevecek",
        "seveceğiz",
        "seveceksiniz",
        "sevecekler",
      ],
      habitual: [
        "severim",
        "seversin",
        "sever",
        "severiz",
        "seversiniz",
        "severler",
      ],
    },
  },
];

export const GRAMMAR_EXAMPLES = [
  {
    id: "yapmak-past",
    tenseId: "past",
    text: "Dün ödevimi yaptım.",
    textRu: "Вчера я сделал уроки.",
  },
  {
    id: "yapmak-present",
    tenseId: "present",
    text: "Şimdi çay yapıyorum.",
    textRu: "Сейчас я делаю чай.",
  },
  {
    id: "yapmak-future",
    tenseId: "future",
    text: "Yarın pasta yapacağım.",
    textRu: "Завтра я буду делать торт.",
  },
] as const;

export const GRAMMAR_CASES = [
  {
    id: "yalin",
    labelTr: "Yalın hâl",
    questionTr: "kim? ne?",
    questionSpeak: "Kim? Ne?",
    hintRu: "Кто? Что? — начальная форма слова.",
  },
  {
    id: "belirtme",
    labelTr: "Belirtme hâli",
    questionTr: "kimi? neyi?",
    questionSpeak: "Kimi? Neyi?",
    hintRu: "Кого? Что? — дополнение, на которое направлено действие.",
  },
  {
    id: "yonelme",
    labelTr: "Yönelme hâli",
    questionTr: "kime? neye?",
    questionSpeak: "Kime? Neye?",
    hintRu: "Кому? Чему? Куда? — направление или адресат.",
  },
  {
    id: "bulunma",
    labelTr: "Bulunma hâli",
    questionTr: "kimde? nerede?",
    questionSpeak: "Kimde? Nerede?",
    hintRu: "У кого? Где? — место, где находится предмет или человек.",
  },
  {
    id: "ayrilma",
    labelTr: "Ayrılma hâli",
    questionTr: "kimden? nereden?",
    questionSpeak: "Kimden? Nereden?",
    hintRu: "От кого? Откуда? — исходная точка или источник.",
  },
] as const;

export interface GrammarNoun {
  id: string;
  word: string;
  meaningRu: string;
  singular: readonly string[];
  plural: readonly string[];
}

export const GRAMMAR_NOUNS: readonly GrammarNoun[] = [
  {
    id: "ev",
    word: "ev",
    meaningRu: "дом",
    singular: ["ev", "evi", "eve", "evde", "evden"],
    plural: ["evler", "evleri", "evlere", "evlerde", "evlerden"],
  },
  {
    id: "araba",
    word: "araba",
    meaningRu: "машина",
    singular: ["araba", "arabayı", "arabaya", "arabada", "arabadan"],
    plural: [
      "arabalar",
      "arabaları",
      "arabalara",
      "arabalarda",
      "arabalardan",
    ],
  },
  {
    id: "kitap",
    word: "kitap",
    meaningRu: "книга",
    singular: ["kitap", "kitabı", "kitaba", "kitapta", "kitaptan"],
    plural: [
      "kitaplar",
      "kitapları",
      "kitaplara",
      "kitaplarda",
      "kitaplardan",
    ],
  },
  {
    id: "okul",
    word: "okul",
    meaningRu: "школа",
    singular: ["okul", "okulu", "okula", "okulda", "okuldan"],
    plural: ["okullar", "okulları", "okullara", "okullarda", "okullardan"],
  },
  {
    id: "kedi",
    word: "kedi",
    meaningRu: "кошка",
    singular: ["kedi", "kediyi", "kediye", "kedide", "kediden"],
    plural: [
      "kediler",
      "kedileri",
      "kedilere",
      "kedilerde",
      "kedilerden",
    ],
  },
  {
    id: "masa",
    word: "masa",
    meaningRu: "стол",
    singular: ["masa", "masayı", "masaya", "masada", "masadan"],
    plural: ["masalar", "masaları", "masalara", "masalarda", "masalardan"],
  },
  {
    id: "cocuk",
    word: "çocuk",
    meaningRu: "ребёнок",
    singular: ["çocuk", "çocuğu", "çocuğa", "çocukta", "çocuktan"],
    plural: [
      "çocuklar",
      "çocukları",
      "çocuklara",
      "çocuklarda",
      "çocuklardan",
    ],
  },
  {
    id: "sehir",
    word: "şehir",
    meaningRu: "город",
    singular: ["şehir", "şehri", "şehre", "şehirde", "şehirden"],
    plural: [
      "şehirler",
      "şehirleri",
      "şehirlere",
      "şehirlerde",
      "şehirlerden",
    ],
  },
  {
    id: "arkadas",
    word: "arkadaş",
    meaningRu: "друг",
    singular: ["arkadaş", "arkadaşı", "arkadaşa", "arkadaşta", "arkadaştan"],
    plural: [
      "arkadaşlar",
      "arkadaşları",
      "arkadaşlara",
      "arkadaşlarda",
      "arkadaşlardan",
    ],
  },
  {
    id: "su",
    word: "su",
    meaningRu: "вода",
    singular: ["su", "suyu", "suya", "suda", "sudan"],
    plural: ["sular", "suları", "sulara", "sularda", "sulardan"],
  },
  {
    id: "bahce",
    word: "bahçe",
    meaningRu: "сад",
    singular: ["bahçe", "bahçeyi", "bahçeye", "bahçede", "bahçeden"],
    plural: [
      "bahçeler",
      "bahçeleri",
      "bahçelere",
      "bahçelerde",
      "bahçelerden",
    ],
  },
  {
    id: "kapi",
    word: "kapı",
    meaningRu: "дверь",
    singular: ["kapı", "kapıyı", "kapıya", "kapıda", "kapıdan"],
    plural: ["kapılar", "kapıları", "kapılara", "kapılarda", "kapılardan"],
  },
];

export interface GrammarPronounDeclension {
  id: string;
  word: string;
  meaningRu: string;
  forms: readonly string[];
}

export const GRAMMAR_PRONOUNS: readonly GrammarPronounDeclension[] = [
  {
    id: "ben",
    word: "ben",
    meaningRu: "я",
    forms: ["ben", "beni", "bana", "bende", "benden"],
  },
  {
    id: "sen",
    word: "sen",
    meaningRu: "ты",
    forms: ["sen", "seni", "sana", "sende", "senden"],
  },
  {
    id: "o",
    word: "o",
    meaningRu: "он, она, оно",
    forms: ["o", "onu", "ona", "onda", "ondan"],
  },
  {
    id: "biz",
    word: "biz",
    meaningRu: "мы",
    forms: ["biz", "bizi", "bize", "bizde", "bizden"],
  },
  {
    id: "siz",
    word: "siz",
    meaningRu: "вы",
    forms: ["siz", "sizi", "size", "sizde", "sizden"],
  },
  {
    id: "onlar",
    word: "onlar",
    meaningRu: "они",
    forms: ["onlar", "onları", "onlara", "onlarda", "onlardan"],
  },
  {
    id: "bu",
    word: "bu",
    meaningRu: "этот, эта, это",
    forms: ["bu", "bunu", "buna", "bunda", "bundan"],
  },
  {
    id: "su",
    word: "şu",
    meaningRu: "вот тот, вон тот",
    forms: ["şu", "şunu", "şuna", "şunda", "şundan"],
  },
];

export function verbFormId(
  verbId: string,
  tenseId: GrammarTenseId,
  personIndex: number,
): string {
  return `${verbId}-${tenseId}-${personIndex}`;
}

export function nounFormId(
  nounId: string,
  numberId: "singular" | "plural",
  caseIndex: number,
): string {
  return `${nounId}-${numberId}-${caseIndex}`;
}

export function pronounFormId(pronounId: string, caseIndex: number): string {
  return `pronoun-${pronounId}-${caseIndex}`;
}

export function caseQuestionId(caseIndex: number): string {
  return `case-question-${caseIndex}`;
}

export interface GrammarAudioManifestItem {
  kind: "form" | "example";
  out: string;
  text: string;
  rate: string;
}

/** Единый список MP3 для генератора и проверки файлов: 405 форм/вопросов и 3 примера. */
export function getGrammarAudioManifest(): GrammarAudioManifestItem[] {
  const items: GrammarAudioManifestItem[] = [];

  for (const verb of GRAMMAR_VERBS) {
    for (const tense of GRAMMAR_TENSES) {
      const forms = verb.forms[tense.id];
      forms.forEach((form, personIndex) => {
        items.push({
          kind: "form",
          out: `grammar/forms/${verbFormId(verb.id, tense.id, personIndex)}.mp3`,
          text: form,
          rate: "-10%",
        });
      });
    }
  }

  for (const noun of GRAMMAR_NOUNS) {
    noun.singular.forEach((form, caseIndex) => {
      items.push({
        kind: "form",
        out: `grammar/forms/${nounFormId(noun.id, "singular", caseIndex)}.mp3`,
        text: form,
        rate: "-10%",
      });
    });
    noun.plural.forEach((form, caseIndex) => {
      items.push({
        kind: "form",
        out: `grammar/forms/${nounFormId(noun.id, "plural", caseIndex)}.mp3`,
        text: form,
        rate: "-10%",
      });
    });
  }

  for (const pronoun of GRAMMAR_PRONOUNS) {
    pronoun.forms.forEach((form, caseIndex) => {
      items.push({
        kind: "form",
        out: `grammar/forms/${pronounFormId(pronoun.id, caseIndex)}.mp3`,
        text: form,
        rate: "-10%",
      });
    });
  }

  GRAMMAR_CASES.forEach((grammarCase, caseIndex) => {
    items.push({
      kind: "form",
      out: `grammar/forms/${caseQuestionId(caseIndex)}.mp3`,
      text: grammarCase.questionSpeak,
      rate: "-14%",
    });
  });

  for (const example of GRAMMAR_EXAMPLES) {
    items.push({
      kind: "example",
      out: `grammar/examples/${example.id}.mp3`,
      text: example.text,
      rate: "-6%",
    });
  }

  return items;
}
