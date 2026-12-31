"use client";

import { useCallback, useState } from "react";

import { useAudio } from "@/components/audio/audio-context";
import { SpeakButton } from "@/components/audio/SpeakButton";
import {
  GRAMMAR_CASES,
  GRAMMAR_EXAMPLES,
  GRAMMAR_NOUNS,
  GRAMMAR_PERSONS,
  GRAMMAR_PRONOUNS,
  GRAMMAR_TENSES,
  GRAMMAR_VERBS,
  caseQuestionId,
  nounFormId,
  pronounFormId,
  verbFormId,
} from "@/data/grammar";
import { grammarExampleAudioSrc, grammarFormAudioSrc } from "@/lib/audio";
import { cn } from "@/lib/cn";
import type { GrammarTopicId } from "@/lib/grammarTopics";

const FIRST_VERB = GRAMMAR_VERBS[0]!;
const FIRST_NOUN = GRAMMAR_NOUNS[0]!;
const FIRST_PRONOUN = GRAMMAR_PRONOUNS[0]!;

function chipClass(isActive: boolean): string {
  return cn(
    "inline-flex min-h-10 items-center justify-center rounded-full border px-3.5 py-2 text-sm font-bold transition-all",
    isActive
      ? "border-accent bg-accent text-on-accent shadow-soft"
      : "border-line bg-surface text-ink hover:border-accent/55 hover:bg-accent-soft",
  );
}

export type GrammarExplorerSection = "all" | GrammarTopicId;

export function GrammarExplorer({
  section = "all",
}: {
  section?: GrammarExplorerSection;
} = {}) {
  const { stop } = useAudio();
  const [verbId, setVerbId] = useState<string>(FIRST_VERB.id);
  const [nounId, setNounId] = useState<string>(FIRST_NOUN.id);
  const [pronounId, setPronounId] = useState<string>(FIRST_PRONOUN.id);

  const selectedVerb =
    GRAMMAR_VERBS.find((verb) => verb.id === verbId) ?? FIRST_VERB;
  const selectedNoun =
    GRAMMAR_NOUNS.find((noun) => noun.id === nounId) ?? FIRST_NOUN;
  const selectedPronoun =
    GRAMMAR_PRONOUNS.find((item) => item.id === pronounId) ?? FIRST_PRONOUN;

  const selectVerb = useCallback(
    (id: string) => {
      stop();
      setVerbId(id);
    },
    [stop],
  );

  const selectNoun = useCallback(
    (id: string) => {
      stop();
      setNounId(id);
    },
    [stop],
  );

  const selectPronoun = useCallback(
    (id: string) => {
      stop();
      setPronounId(id);
    },
    [stop],
  );

  return (
    <div className="space-y-10 sm:space-y-12" data-testid="grammar-explorer">
      {/* 1. Спряжение глаголов */}
      {section === "all" || section === "verbs" ? (
      <div data-testid="grammar-verbs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold tracking-[-0.025em] text-ink sm:text-xl">
              Спряжение глаголов: времена
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Выберите глагол: покажем шесть лиц во временах «я сделал», «я делаю»
              и «я буду делать», а также «я делаю обычно». Внутри таблиц — только
              турецкие формы.
            </p>
          </div>
          <p className="text-xs font-semibold text-muted">
            Перевод: <span className="text-ink">{selectedVerb.meaningRu}</span>
          </p>
        </div>

        <div
          role="group"
          aria-label="Выбор глагола для спряжения"
          className="mt-4 flex flex-wrap gap-2"
        >
          {GRAMMAR_VERBS.map((verb) => (
            <button
              key={verb.id}
              type="button"
              aria-pressed={selectedVerb.id === verb.id}
              onClick={() => selectVerb(verb.id)}
              data-testid={`grammar-verb-${verb.id}`}
              className={chipClass(selectedVerb.id === verb.id)}
            >
              <span lang="tr">{verb.infinitive}</span>
            </button>
          ))}
        </div>

        {/* Три живых примера «я сделал / я делаю / я буду делать» */}
        <div className="mt-5 rounded-2xl border border-line bg-surface/70 p-4 sm:p-5">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted">
            Примеры с глаголом «делать»
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {GRAMMAR_EXAMPLES.map((example) => (
              <div
                key={example.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-line/70 bg-bg/45 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p
                    lang="tr"
                    className="text-base font-bold leading-snug text-ink"
                  >
                    {example.text}
                  </p>
                  <SpeakButton
                    audioKey={`grammar-example-${example.id}`}
                    src={grammarExampleAudioSrc(example.id)}
                    text={example.text}
                    label={example.text}
                    testId="grammar-example-audio"
                    size="sm"
                  />
                </div>
                <p className="text-xs font-semibold text-muted">
                  {example.textRu}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {GRAMMAR_TENSES.map((tense) => (
            <article
              key={tense.id}
              data-testid={`grammar-tense-${tense.id}`}
              className="rounded-2xl border border-line bg-surface p-4 shadow-soft"
            >
              <h4
                lang="tr"
                className="font-display text-sm font-semibold text-accent"
              >
                {tense.labelTr}
              </h4>
              <p className="mt-1 text-xs font-semibold text-ink-soft">
                {tense.labelRu}
              </p>
              <ul className="mt-3 space-y-1" data-testid="grammar-tense-forms">
                {tenseFormsFor(selectedVerb, tense.id).map((form, index) => {
                  const formId = verbFormId(
                    selectedVerb.id,
                    tense.id,
                    index,
                  );
                  return (
                    <li
                      key={formId}
                      data-testid={`grammar-cell-${formId}`}
                      className="flex items-center gap-2 rounded-xl px-2 py-1.5 odd:bg-bg/55"
                    >
                      <span
                        lang="tr"
                        className="w-11 shrink-0 text-xs font-semibold text-muted"
                      >
                        {GRAMMAR_PERSONS[index]}
                      </span>
                      <span
                        lang="tr"
                        className="min-w-0 flex-1 break-words text-[0.95rem] font-bold leading-snug text-ink"
                      >
                        {form}
                      </span>
                      <SpeakButton
                        audioKey={`grammar-${formId}`}
                        src={grammarFormAudioSrc(formId)}
                        text={form}
                        label={form}
                        testId="grammar-form-audio"
                        size="sm"
                      />
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {GRAMMAR_TENSES.map((tense) => (
            <p
              key={tense.id}
              className="rounded-xl border border-line/70 bg-surface/60 px-3.5 py-2.5 text-xs leading-relaxed text-muted"
            >
              <span className="font-bold text-ink">{tense.labelRu}:</span>{" "}
              {tense.hintRu}
            </p>
          ))}
        </div>
      </div>
      ) : null}

      {/* 2. Склонение существительных */}
      {section === "all" || section === "nouns" ? (
      <div data-testid="grammar-nouns">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold tracking-[-0.025em] text-ink sm:text-xl">
              Склонение существительных (падежи)
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Пять турецких падежей в единственном и множественном числе. В таблице
              — только турецкие названия падежей, вопросы и формы: например, p
              смягчается в b перед гласной, а после гласной в аккузативе появляется
              связующая y.
            </p>
          </div>
          <p className="text-xs font-semibold text-muted">
            Перевод: <span className="text-ink">{selectedNoun.meaningRu}</span>
          </p>
        </div>

        <div
          role="group"
          aria-label="Выбор существительного для склонения"
          className="mt-4 flex flex-wrap gap-2"
        >
          {GRAMMAR_NOUNS.map((noun) => (
            <button
              key={noun.id}
              type="button"
              aria-pressed={selectedNoun.id === noun.id}
              onClick={() => selectNoun(noun.id)}
              data-testid={`grammar-noun-${noun.id}`}
              className={chipClass(selectedNoun.id === noun.id)}
            >
              <span lang="tr">{noun.word}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-surface p-3 shadow-soft sm:p-5">
          <div className="hidden sm:grid sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-4 sm:px-2 sm:pb-3">
            <span lang="tr" className="text-xs font-bold text-muted">
              Hâl
            </span>
            <span lang="tr" className="text-xs font-bold text-muted">
              Tekil
            </span>
            <span lang="tr" className="text-xs font-bold text-muted">
              Çoğul
            </span>
          </div>

          <ul
            className="space-y-2 sm:space-y-0 sm:divide-y sm:divide-line/70"
            data-testid="grammar-noun-forms"
          >
            {GRAMMAR_CASES.map((grammarCase, caseIndex) => {
              const questionId = caseQuestionId(caseIndex);
              return (
                <li
                  key={grammarCase.id}
                  className="grid grid-cols-2 gap-2 rounded-xl bg-bg/40 p-2.5 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-4 sm:rounded-none sm:bg-transparent sm:p-2 sm:px-2"
                >
                  <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 sm:col-span-1 sm:justify-start sm:gap-3">
                    <span
                      lang="tr"
                      className="text-sm font-bold text-ink"
                    >
                      {grammarCase.labelTr}
                    </span>
                    <span className="flex items-center gap-1">
                      <span
                        lang="tr"
                        className="text-xs font-bold text-accent"
                      >
                        {grammarCase.questionTr}
                      </span>
                      <SpeakButton
                        audioKey={`grammar-${questionId}`}
                        src={grammarFormAudioSrc(questionId)}
                        text={grammarCase.questionSpeak}
                        label={grammarCase.questionTr}
                        testId="grammar-case-question-audio"
                        size="sm"
                      />
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-surface px-2 py-1.5 sm:rounded-none sm:bg-transparent sm:p-0">
                    <span
                      lang="tr"
                      className="text-[0.64rem] font-bold text-muted sm:hidden"
                    >
                      Tekil
                    </span>
                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <span
                        lang="tr"
                        data-testid={`grammar-noun-sg-${caseIndex}`}
                        className="min-w-0 break-words text-sm font-bold leading-snug text-ink sm:text-[0.95rem]"
                      >
                        {selectedNoun.singular[caseIndex]}
                      </span>
                      <SpeakButton
                        audioKey={`grammar-${nounFormId(selectedNoun.id, "singular", caseIndex)}`}
                        src={grammarFormAudioSrc(
                          nounFormId(selectedNoun.id, "singular", caseIndex),
                        )}
                        text={selectedNoun.singular[caseIndex] ?? ""}
                        label={selectedNoun.singular[caseIndex] ?? ""}
                        testId="grammar-form-audio"
                        size="sm"
                      />
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-surface px-2 py-1.5 sm:rounded-none sm:bg-transparent sm:p-0">
                    <span
                      lang="tr"
                      className="text-[0.64rem] font-bold text-muted sm:hidden"
                    >
                      Çoğul
                    </span>
                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <span
                        lang="tr"
                        data-testid={`grammar-noun-pl-${caseIndex}`}
                        className="min-w-0 break-words text-sm font-bold leading-snug text-ink sm:text-[0.95rem]"
                      >
                        {selectedNoun.plural[caseIndex]}
                      </span>
                      <SpeakButton
                        audioKey={`grammar-${nounFormId(selectedNoun.id, "plural", caseIndex)}`}
                        src={grammarFormAudioSrc(
                          nounFormId(selectedNoun.id, "plural", caseIndex),
                        )}
                        text={selectedNoun.plural[caseIndex] ?? ""}
                        label={selectedNoun.plural[caseIndex] ?? ""}
                        testId="grammar-form-audio"
                        size="sm"
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Внимание: в единственном числе после согласной окончания начинаются с
          гласной (-i/-ı/-u/-ü, -e/-a, -de/-da, -den/-dan), а во множественном
          сначала добавляется -lar/-ler, и гармония гласных держится на a или e.
        </p>
      </div>
      ) : null}

      {/* 3. Склонение местоимений */}
      {section === "all" || section === "pronouns" ? (
      <div data-testid="grammar-pronouns">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold tracking-[-0.025em] text-ink sm:text-xl">
              Склонение местоимений
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Те же пять падежей для местоимений. У ben и sen перед окончанием
              на -a гласная основы переходит в a (bana, sana), а у o, bu и şu в
              косвенных падежах появляется связующий n (onu, bunu, şunu).
            </p>
          </div>
          <p className="text-xs font-semibold text-muted">
            Перевод:{" "}
            <span className="text-ink">{selectedPronoun.meaningRu}</span>
          </p>
        </div>

        <div
          role="group"
          aria-label="Выбор местоимения для склонения"
          className="mt-4 flex flex-wrap gap-2"
        >
          {GRAMMAR_PRONOUNS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={selectedPronoun.id === item.id}
              onClick={() => selectPronoun(item.id)}
              data-testid={`grammar-pronoun-${item.id}`}
              className={chipClass(selectedPronoun.id === item.id)}
            >
              <span lang="tr">{item.word}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-surface p-3 shadow-soft sm:p-5">
          <div className="hidden sm:grid sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:gap-4 sm:px-2 sm:pb-3">
            <span lang="tr" className="text-xs font-bold text-muted">
              Hâl
            </span>
            <span lang="tr" className="text-xs font-bold text-muted">
              {selectedPronoun.word}
            </span>
          </div>

          <ul
            className="space-y-2 sm:space-y-0 sm:divide-y sm:divide-line/70"
            data-testid="grammar-pronoun-forms"
          >
            {GRAMMAR_CASES.map((grammarCase, caseIndex) => {
              const form = selectedPronoun.forms[caseIndex] ?? "";
              const formId = pronounFormId(selectedPronoun.id, caseIndex);
              const questionId = caseQuestionId(caseIndex);
              return (
                <li
                  key={grammarCase.id}
                  className="flex flex-col gap-2.5 rounded-xl bg-bg/40 p-3 sm:grid sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:items-center sm:gap-4 sm:rounded-none sm:bg-transparent sm:p-2 sm:px-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-3">
                    <span lang="tr" className="text-sm font-bold text-ink">
                      {grammarCase.labelTr}
                    </span>
                    <span className="flex items-center gap-1">
                      <span
                        lang="tr"
                        className="text-xs font-bold text-accent"
                      >
                        {grammarCase.questionTr}
                      </span>
                      <SpeakButton
                        audioKey={`grammar-${questionId}`}
                        src={grammarFormAudioSrc(questionId)}
                        text={grammarCase.questionSpeak}
                        label={grammarCase.questionTr}
                        testId="grammar-case-question-audio"
                        size="sm"
                      />
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-surface px-2.5 py-1.5 sm:rounded-none sm:bg-transparent sm:p-0">
                    <span
                      lang="tr"
                      data-testid={`grammar-pronoun-form-${caseIndex}`}
                      className="min-w-0 break-words text-base font-bold text-ink"
                    >
                      {form}
                    </span>
                    <SpeakButton
                      audioKey={`grammar-${formId}`}
                      src={grammarFormAudioSrc(formId)}
                      text={form}
                      label={form}
                      testId="grammar-form-audio"
                      size="sm"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      ) : null}
    </div>
  );
}

function tenseFormsFor(
  verb: (typeof GRAMMAR_VERBS)[number],
  tenseId: (typeof GRAMMAR_TENSES)[number]["id"],
): readonly string[] {
  return verb.forms[tenseId];
}
