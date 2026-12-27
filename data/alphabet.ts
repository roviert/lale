export type AlphabetKind = "vowel" | "consonant";

export interface AlphabetLetter {
  /** ASCII-идентификатор для озвучки и data-атрибутов. */
  id: string;
  upper: string;
  lower: string;
  /** Название буквы по-турецки: «çe», «yumuşak ge». */
  name: string;
  /** Текст, который отправляется в озвучку (название буквы). */
  speak: string;
  /** Короткая русская подсказка, как читается буква. */
  soundRu: string;
  kind: AlphabetKind;
  /** Объяснение для новичка: звук и отличия от привычной кириллицы. */
  description: string;
  exampleTr: string;
  exampleRu: string;
}

export interface AlphabetNote {
  title: string;
  text: string;
}

/**
 * Турецкий алфавит: 29 букв в официальном порядке.
 * Q, W, X в алфавите отсутствуют.
 */
export const ALPHABET_LETTERS = [
  {
    id: "a",
    upper: "A",
    lower: "a",
    name: "a",
    speak: "a",
    soundRu: "а",
    kind: "vowel",
    description:
      "Открытый гласный «а», как в русском «мама». Произносится чётко в любом слоге, без редукции.",
    exampleTr: "araba",
    exampleRu: "машина",
  },
  {
    id: "b",
    upper: "B",
    lower: "b",
    name: "be",
    speak: "be",
    soundRu: "б",
    kind: "consonant",
    description:
      "Звук «б», как в русском «банк». Всегда звонкий, без придыхания.",
    exampleTr: "baba",
    exampleRu: "отец, папа",
  },
  {
    id: "c",
    upper: "C",
    lower: "c",
    name: "ce",
    speak: "ce",
    soundRu: "дж",
    kind: "consonant",
    description:
      "Читается как слитное «дж» — как в русском «джем» или английском «jazz». Не путайте с латинской C из английского: это не «к» и не «с».",
    exampleTr: "ceket",
    exampleRu: "куртка",
  },
  {
    id: "c-cedilla",
    upper: "Ç",
    lower: "ç",
    name: "çe",
    speak: "çe",
    soundRu: "ч",
    kind: "consonant",
    description:
      "Звук «ч», как в русском «чай». Чёрточка внизу (седиль) отличает Ç от буквы C.",
    exampleTr: "çay",
    exampleRu: "чай",
  },
  {
    id: "d",
    upper: "D",
    lower: "d",
    name: "de",
    speak: "de",
    soundRu: "д",
    kind: "consonant",
    description: "Звук «д», как в русском «дом».",
    exampleTr: "dil",
    exampleRu: "язык",
  },
  {
    id: "e",
    upper: "E",
    lower: "e",
    name: "e",
    speak: "e",
    soundRu: "э",
    kind: "vowel",
    description:
      "Гласный «э», как в русском «это» — не «е» и не «ё». В турецком нет буквы «ё»: «ev» звучит примерно как «эв».",
    exampleTr: "ev",
    exampleRu: "дом",
  },
  {
    id: "f",
    upper: "F",
    lower: "f",
    name: "fe",
    speak: "fe",
    soundRu: "ф",
    kind: "consonant",
    description: "Звук «ф», как в русском «факт».",
    exampleTr: "fil",
    exampleRu: "слон",
  },
  {
    id: "g",
    upper: "G",
    lower: "g",
    name: "ge",
    speak: "ge",
    soundRu: "г",
    kind: "consonant",
    description: "Звук «г», как в русском «город».",
    exampleTr: "gün",
    exampleRu: "день",
  },
  {
    id: "g-breve",
    upper: "Ğ",
    lower: "ğ",
    name: "yumuşak ge",
    speak: "yumuşak ge",
    soundRu: "≈й",
    kind: "consonant",
    description:
      "«Мягкое г» (yumuşak ge). Само по себе почти не произносится: удлиняет предыдущий гласный или даёт лёгкий переход «й». Слово «dağ» звучит примерно как «даа». В начале слова Ğ не встречается.",
    exampleTr: "dağ",
    exampleRu: "гора",
  },
  {
    id: "h",
    upper: "H",
    lower: "h",
    name: "he",
    speak: "he",
    soundRu: "х",
    kind: "consonant",
    description:
      "Лёгкий выдох «х», как в английском «home». Мягче русского «х» в слове «хата».",
    exampleTr: "hava",
    exampleRu: "погода; воздух",
  },
  {
    id: "i-dotless",
    upper: "I",
    lower: "ı",
    name: "ı",
    speak: "ı",
    soundRu: "ы",
    kind: "vowel",
    description:
      "Задний гласный «ы» — без округления губ. Заглавная буква без точки — I, строчная без точки — ı. Это отдельная буква, не вариант «и».",
    exampleTr: "kadın",
    exampleRu: "женщина",
  },
  {
    id: "i-dotted",
    upper: "İ",
    lower: "i",
    name: "i",
    speak: "i",
    soundRu: "и",
    kind: "vowel",
    description:
      "Гласный «и», как в русском «игра». Строчная — i с точкой, заглавная — İ с точкой. Не путайте пары İ / i («и») и I / ı («ы»).",
    exampleTr: "iyi",
    exampleRu: "хорошо",
  },
  {
    id: "j",
    upper: "J",
    lower: "j",
    name: "je",
    speak: "je",
    soundRu: "ж",
    kind: "consonant",
    description:
      "Звук «ж», как в русском «журнал». В исконно турецких словах встречается редко, чаще в заимствованиях.",
    exampleTr: "müjde",
    exampleRu: "добрая весть",
  },
  {
    id: "k",
    upper: "K",
    lower: "k",
    name: "ke",
    speak: "ke",
    soundRu: "к",
    kind: "consonant",
    description: "Звук «к», как в русском «книга».",
    exampleTr: "kitap",
    exampleRu: "книга",
  },
  {
    id: "l",
    upper: "L",
    lower: "l",
    name: "le",
    speak: "le",
    soundRu: "ль",
    kind: "consonant",
    description:
      "Похож на «л» в слове «липа»: кончик языка у верхних зубов. Не твёрдое «л», как в «ложка».",
    exampleTr: "lale",
    exampleRu: "тюльпан",
  },
  {
    id: "m",
    upper: "M",
    lower: "m",
    name: "me",
    speak: "me",
    soundRu: "м",
    kind: "consonant",
    description: "Звук «м», как в русском «мир».",
    exampleTr: "masa",
    exampleRu: "стол",
  },
  {
    id: "n",
    upper: "N",
    lower: "n",
    name: "ne",
    speak: "ne",
    soundRu: "н",
    kind: "consonant",
    description: "Звук «н», как в русском «нос».",
    exampleTr: "nar",
    exampleRu: "гранат",
  },
  {
    id: "o",
    upper: "O",
    lower: "o",
    name: "o",
    speak: "o",
    soundRu: "о",
    kind: "vowel",
    description:
      "Округлённый гласный «о», как в русском «он». В любом слоге звучит полно, без редукции в «а».",
    exampleTr: "okul",
    exampleRu: "школа",
  },
  {
    id: "o-umlaut",
    upper: "Ö",
    lower: "ö",
    name: "ö",
    speak: "ö",
    soundRu: "э/о",
    kind: "vowel",
    description:
      "Передний огублённый гласный: округлите губы, как для «о», но произнесите «э». Похоже на немецкое ö; прямого аналога в русском нет. Это не «ё».",
    exampleTr: "göz",
    exampleRu: "глаз",
  },
  {
    id: "p",
    upper: "P",
    lower: "p",
    name: "pe",
    speak: "pe",
    soundRu: "п",
    kind: "consonant",
    description: "Звук «п», как в русском «парк».",
    exampleTr: "pazar",
    exampleRu: "рынок; воскресенье",
  },
  {
    id: "r",
    upper: "R",
    lower: "r",
    name: "re",
    speak: "re",
    soundRu: "р",
    kind: "consonant",
    description:
      "Одноударное «р»: один быстрый удар кончиком языка. Не раскатистое русское «ррр».",
    exampleTr: "renk",
    exampleRu: "цвет",
  },
  {
    id: "s",
    upper: "S",
    lower: "s",
    name: "se",
    speak: "se",
    soundRu: "с",
    kind: "consonant",
    description: "Звук «с», как в русском «солнце».",
    exampleTr: "su",
    exampleRu: "вода",
  },
  {
    id: "s-cedilla",
    upper: "Ş",
    lower: "ş",
    name: "şe",
    speak: "şe",
    soundRu: "ш",
    kind: "consonant",
    description:
      "Звук «ш», как в русском «школа». Седиль внизу отличает Ş от буквы S.",
    exampleTr: "şeker",
    exampleRu: "сахар",
  },
  {
    id: "t",
    upper: "T",
    lower: "t",
    name: "te",
    speak: "te",
    soundRu: "т",
    kind: "consonant",
    description: "Звук «т», как в русском «тихо».",
    exampleTr: "tuz",
    exampleRu: "соль",
  },
  {
    id: "u",
    upper: "U",
    lower: "u",
    name: "u",
    speak: "u",
    soundRu: "у",
    kind: "vowel",
    description:
      "Округлённый гласный «у», как в русском «утро». Произносится чётко в любом слоге.",
    exampleTr: "uçak",
    exampleRu: "самолёт",
  },
  {
    id: "u-umlaut",
    upper: "Ü",
    lower: "ü",
    name: "ü",
    speak: "ü",
    soundRu: "и/у",
    kind: "vowel",
    description:
      "Передний огублённый гласный: губы как для «у», а язык — как для «и». Похоже на немецкое ü; прямого аналога в русском нет. Это не «ю».",
    exampleTr: "üzüm",
    exampleRu: "виноград",
  },
  {
    id: "v",
    upper: "V",
    lower: "v",
    name: "ve",
    speak: "ve",
    soundRu: "в",
    kind: "consonant",
    description: "Звук «в», как в русском «вода».",
    exampleTr: "vapur",
    exampleRu: "пароход",
  },
  {
    id: "y",
    upper: "Y",
    lower: "y",
    name: "ye",
    speak: "ye",
    soundRu: "й",
    kind: "consonant",
    description:
      "Согласный «й», как в русском «йод». Часто смягчает следующий гласный: «yıl» звучит близко к «йыл».",
    exampleTr: "yıldız",
    exampleRu: "звезда",
  },
  {
    id: "z",
    upper: "Z",
    lower: "z",
    name: "ze",
    speak: "ze",
    soundRu: "з",
    kind: "consonant",
    description: "Звук «з», как в русском «зима».",
    exampleTr: "zaman",
    exampleRu: "время",
  },
] as const satisfies readonly AlphabetLetter[];

export const ALPHABET_TOTAL = ALPHABET_LETTERS.length;

export const ALPHABET_BY_ID: ReadonlyMap<string, AlphabetLetter> = new Map(
  ALPHABET_LETTERS.map((letter) => [letter.id, letter]),
);

export const ALPHABET_KIND_META: Record<
  AlphabetKind,
  { label: string; tone: string }
> = {
  vowel: { label: "Гласная", tone: "bg-accent-soft text-accent" },
  consonant: { label: "Согласная", tone: "bg-deck-teal/10 text-deck-teal" },
};

export const ALPHABET_VOWELS: readonly AlphabetLetter[] =
  ALPHABET_LETTERS.filter((letter) => letter.kind === "vowel");

export const ALPHABET_CONSONANTS: readonly AlphabetLetter[] =
  ALPHABET_LETTERS.filter((letter) => letter.kind === "consonant");

export const ALPHABET_NOTES: readonly AlphabetNote[] = [
  {
    title: "29 букв — без Q, W и X",
    text: "Турецкий алфавит — латиница из 29 букв. Q, W и X в нём нет. Буквы читаются в основном «как пишутся», но не по английским правилам: C — это «дж», а J — «ж».",
  },
  {
    title: "Две разные пары i / ı",
    text: "İ (заглавная с точкой) и i (строчная с точкой) — это «и». I (заглавная без точки) и ı (строчная без точки) — это «ы». Это разные буквы и разные слова: iyi — «хорошо», kadın — «женщина».",
  },
  {
    title: "C, Ç, J, Ş и Ğ",
    text: "C = дж, Ç = ч, J = ж, Ş = ш. Ğ («мягкое г») почти не произносится отдельным звуком, а удлиняет соседний гласный или даёт лёгкий «й».",
  },
  {
    title: "Восемь гласных без редукции",
    text: "Гласные a, e, ı, i, o, ö, u, ü звучат чётко в каждом слоге, даже без ударения. Букв Ё, Ю, Я, Ы, Э, Ь и Ъ в турецком алфавите нет. Ö и Ü — огублённые передние гласные, как в немецком.",
  },
];
