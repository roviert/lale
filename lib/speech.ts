export interface SpeechVoiceLike {
  readonly lang: string;
  readonly name?: string;
  readonly default?: boolean;
  readonly localService?: boolean;
}

export function normalizeVoiceLang(lang: string): string {
  return lang.trim().toLowerCase().replace(/_/g, "-");
}

function isTurkishVoice(voice: SpeechVoiceLike): boolean {
  const lang = normalizeVoiceLang(voice.lang);
  return lang === "tr" || lang.startsWith("tr-");
}

function voiceScore(voice: SpeechVoiceLike): number {
  const lang = normalizeVoiceLang(voice.lang);
  let score = 0;

  if (lang !== "tr-tr") {
    score += 4;
  }
  if (!voice.localService) {
    score += 2;
  }
  if (!voice.default) {
    score += 1;
  }

  return score;
}

/**
 * Выбирает лучший турецкий голос из доступных браузеру.
 * Нужен только как запасной вариант: основная озвучка — готовые MP3-файлы.
 */
export function pickTurkishVoice<T extends SpeechVoiceLike>(
  voices: readonly T[],
): T | null {
  const candidates = voices
    .filter(isTurkishVoice)
    .map((voice, index) => ({ voice, index, score: voiceScore(voice) }))
    .sort((a, b) => {
      if (a.score !== b.score) {
        return a.score - b.score;
      }

      const byName = (a.voice.name ?? "").localeCompare(b.voice.name ?? "");

      return byName !== 0 ? byName : a.index - b.index;
    });

  return candidates[0]?.voice ?? null;
}

/**
 * Возвращает турецкий голос Web Speech API, дожидаясь события voiceschanged,
 * если браузер подгружает список голосов асинхронно.
 */
export function getTurkishVoice(
  timeoutMs = 600,
): Promise<SpeechSynthesisVoice | null> {
  if (
    typeof window === "undefined" ||
    typeof window.speechSynthesis === "undefined"
  ) {
    return Promise.resolve(null);
  }

  const synth = window.speechSynthesis;

  function readVoices(): SpeechSynthesisVoice[] {
    try {
      return synth.getVoices();
    } catch {
      return [];
    }
  }

  const immediate = pickTurkishVoice(readVoices());

  if (immediate) {
    return Promise.resolve(immediate);
  }

  return new Promise((resolve) => {
    let settled = false;
    let timer = 0;

    function finish(): void {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      synth.removeEventListener("voiceschanged", finish);
      resolve(pickTurkishVoice(readVoices()));
    }

    synth.addEventListener("voiceschanged", finish);
    timer = window.setTimeout(finish, timeoutMs);
  });
}
