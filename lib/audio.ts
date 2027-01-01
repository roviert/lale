export const AUDIO_BASE_PATH = "/audio/tr";

/** Записанные MP3 есть у первых 500 слов словаря и их примеров. */
export const VOCAB_RECORDED_AUDIO_MAX_ID = 500;

function safeId(value: string | number): string {
  return encodeURIComponent(String(value));
}

/** Озвучка турецкого слова из частотного словаря (записанные MP3: id 1..500). */
export function vocabWordAudioSrc(id: number): string {
  return `${AUDIO_BASE_PATH}/vocab/words/${safeId(id)}.mp3`;
}

/** Озвучка примера к слову из частотного словаря (id 1..500). */
export function vocabExampleAudioSrc(id: number): string {
  return `${AUDIO_BASE_PATH}/vocab/examples/${safeId(id)}.mp3`;
}

/** Озвучка турецкого слова из карточки тренажёра. */
export function cardWordAudioSrc(cardId: string): string {
  return `${AUDIO_BASE_PATH}/cards/words/${safeId(cardId)}.mp3`;
}

/** Озвучка примера из карточки тренажёра. */
export function cardExampleAudioSrc(cardId: string): string {
  return `${AUDIO_BASE_PATH}/cards/examples/${safeId(cardId)}.mp3`;
}

/** Озвучка названия буквы азбуки. */
export function alphabetLetterAudioSrc(letterId: string): string {
  return `${AUDIO_BASE_PATH}/alphabet/letters/${safeId(letterId)}.mp3`;
}

/** Озвучка примера к букве азбуки. */
export function alphabetExampleAudioSrc(letterId: string): string {
  return `${AUDIO_BASE_PATH}/alphabet/examples/${safeId(letterId)}.mp3`;
}

/** Озвучка формы глагола, падежной формы или вопроса падежа из грамматики. */
export function grammarFormAudioSrc(formId: string): string {
  return `${AUDIO_BASE_PATH}/grammar/forms/${safeId(formId)}.mp3`;
}

/** Озвучка примера предложения из раздела грамматики. */
export function grammarExampleAudioSrc(exampleId: string): string {
  return `${AUDIO_BASE_PATH}/grammar/examples/${safeId(exampleId)}.mp3`;
}
