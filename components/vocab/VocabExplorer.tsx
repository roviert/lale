"use client";

import { useMemo, useState } from "react";

import {
  AlertIcon,
  CloseIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  ShieldIcon,
} from "@/components/ui/Icons";
import { VocabCard } from "@/components/vocab/VocabCard";
import { useVocabProgress } from "@/components/vocab/useVocabProgress";
import { cn } from "@/lib/cn";
import { pluralizeRu } from "@/lib/format";
import {
  DEFAULT_VOCAB_LEVEL,
  VOCAB_CATEGORIES,
  VOCAB_CATEGORY_META,
  VOCAB_LEVELS,
  VOCAB_PAGE_SIZE,
  VOCAB_STATUS_FILTERS,
  VOCAB_TOTAL,
  VOCAB_WORDS,
  countVocabStatuses,
  filterVocab,
  formatCoveragePercent,
  formatVocabPercent,
  getVocabLevel,
  type VocabCategory,
  type VocabLevelId,
  type VocabStatusFilter,
} from "@/lib/vocab";

const WORD_FORMS = ["слово", "слова", "слов"] as const;

interface StatTileProps {
  label: string;
  value: number;
  tone: "good" | "warn" | "muted";
  testId: string;
}

function StatTile({ label, value, tone, testId }: StatTileProps) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-2xl border px-2 py-3 sm:px-4",
        tone === "good" && "border-good/25 bg-good/[0.06]",
        tone === "warn" && "border-warn/30 bg-warn/[0.06]",
        tone === "muted" && "border-line bg-bg/50",
      )}
    >
      <p
        className={cn(
          "truncate text-[0.58rem] font-bold uppercase leading-none tracking-[0.04em] sm:text-[0.66rem] sm:tracking-[0.1em]",
          tone === "good" && "text-good",
          tone === "warn" && "text-warn",
          tone === "muted" && "text-muted",
        )}
      >
        {label}
      </p>
      <p
        className="mt-1.5 font-display text-[1.35rem] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[1.55rem]"
        data-testid={testId}
      >
        {value}
      </p>
    </div>
  );
}

interface FilterChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
  testId: string;
}

function FilterChip({ label, active, onClick, testId }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={testId}
      className={cn(
        "inline-flex h-8 items-center justify-center rounded-full border px-3 text-xs font-semibold leading-none transition-colors",
        active
          ? "border-ink bg-ink text-bg"
          : "border-line bg-surface/70 text-ink-soft hover:border-line-strong hover:bg-surface hover:text-ink",
      )}
    >
      {label}
    </button>
  );
}

export interface VocabExplorerProps {
  syncToAccount?: boolean;
}

export function VocabExplorer({ syncToAccount }: VocabExplorerProps = {}) {
  const { progress, hydrated, storageError, toggle } = useVocabProgress({
    syncToAccount,
  });

  const [level, setLevel] = useState<VocabLevelId>(DEFAULT_VOCAB_LEVEL);
  const [category, setCategory] = useState<VocabCategory | "all">("all");
  const [statusFilter, setStatusFilter] = useState<VocabStatusFilter>("all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(VOCAB_PAGE_SIZE);

  const counts = useMemo(
    () => countVocabStatuses(VOCAB_WORDS, progress),
    [progress],
  );
  const filtered = useMemo(
    () =>
      filterVocab(VOCAB_WORDS, {
        level,
        category,
        status: statusFilter,
        query,
        progress,
      }),
    [level, category, statusFilter, query, progress],
  );
  const visibleWords = filtered.slice(0, visibleCount);
  const levelInfo = getVocabLevel(level);
  const learnedPercent =
    counts.total > 0 ? (counts.learned / counts.total) * 100 : 0;
  const repeatPercent =
    counts.total > 0 ? (counts.repeat / counts.total) * 100 : 0;
  const percentLabel = formatVocabPercent(counts.learned, counts.total);
  const hasActiveFilters =
    query.trim().length > 0 ||
    level !== DEFAULT_VOCAB_LEVEL ||
    category !== "all" ||
    statusFilter !== "all";

  const resultText =
    filtered.length === 0
      ? "Ничего не найдено"
      : filtered.length > visibleCount
        ? `Найдено ${filtered.length} ${pluralizeRu(filtered.length, WORD_FORMS)} · показано ${visibleCount}`
        : `Найдено ${filtered.length} ${pluralizeRu(filtered.length, WORD_FORMS)}`;

  const remainingCount = filtered.length - visibleCount;
  const showLoadMore = remainingCount > 0;

  function handleQueryChange(value: string): void {
    setQuery(value);
    setVisibleCount(VOCAB_PAGE_SIZE);
  }

  function handleLevelChange(value: VocabLevelId): void {
    setLevel(value);
    setVisibleCount(VOCAB_PAGE_SIZE);
  }

  function handleCategoryChange(value: VocabCategory | "all"): void {
    setCategory(value);
    setVisibleCount(VOCAB_PAGE_SIZE);
  }

  function handleStatusFilterChange(value: VocabStatusFilter): void {
    setStatusFilter(value);
    setVisibleCount(VOCAB_PAGE_SIZE);
  }

  function resetFilters(): void {
    setQuery("");
    setLevel(DEFAULT_VOCAB_LEVEL);
    setCategory("all");
    setStatusFilter("all");
    setVisibleCount(VOCAB_PAGE_SIZE);
  }

  return (
    <div
      className="relative overflow-hidden rounded-[2rem] border border-line bg-surface shadow-card"
      data-testid="vocab-explorer"
      data-hydrated={hydrated ? "true" : "false"}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
        style={{
          background:
            "linear-gradient(90deg, var(--accent) 0%, #e8b34a 50%, var(--deck-teal) 100%)",
        }}
      />

      <div className="p-5 sm:p-8 lg:p-10">
        {storageError ? (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm leading-relaxed text-ink"
          >
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p>{storageError}</p>
          </div>
        ) : null}

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="w-full min-w-0 max-w-xl">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-muted">
              Выучено по всему словарю
            </p>
            <div className="mt-2 flex flex-wrap items-end gap-x-2.5 gap-y-1">
              <span
                className="font-display text-[2.1rem] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums"
                data-testid="vocab-learned-total"
              >
                {counts.learned}
              </span>
              <span className="pb-0.5 text-sm font-bold text-muted">
                из {counts.total} слов
              </span>
              <span
                className="inline-flex items-center rounded-full bg-accent-soft px-3 py-1 text-xs font-extrabold tabular-nums text-accent"
                data-testid="vocab-learned-percent"
              >
                {percentLabel}
              </span>
            </div>

            <div
              className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={counts.total}
              aria-valuenow={counts.learned}
              aria-label={`Выучено слов из ${counts.total}`}
              data-testid="vocab-progress"
            >
              {learnedPercent > 0 ? (
                <span
                  className="h-full bg-good transition-[width] duration-500"
                  style={{ width: `${learnedPercent}%` }}
                  data-testid="vocab-progress-learned"
                />
              ) : null}
              {repeatPercent > 0 ? (
                <span
                  className="h-full bg-warn transition-[width] duration-500"
                  style={{ width: `${repeatPercent}%` }}
                  data-testid="vocab-progress-repeat"
                />
              ) : null}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Зелёная часть шкалы — выученные слова, янтарная — отмеченные
              «Повторить».
            </p>
          </div>

          <div className="grid w-full shrink-0 grid-cols-3 gap-2 sm:gap-3 lg:w-[23rem]">
            <StatTile
              label="Выучено"
              value={counts.learned}
              tone="good"
              testId="vocab-stat-learned"
            />
            <StatTile
              label="Повторить"
              value={counts.repeat}
              tone="warn"
              testId="vocab-stat-repeat"
            />
            <StatTile
              label="Осталось"
              value={counts.fresh}
              tone="muted"
              testId="vocab-stat-fresh"
            />
          </div>
        </div>

        <div className="mt-7 rounded-3xl border border-line bg-bg/45 p-4 sm:mt-8 sm:p-5">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,28rem)] lg:items-end lg:gap-6">
            <div className="min-w-0">
              <label
                htmlFor="vocab-search"
                className="block text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted"
              >
                Поиск по слову или переводу
              </label>
              <div className="relative mt-2">
                <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="vocab-search"
                  type="search"
                  value={query}
                  onChange={(event) => handleQueryChange(event.target.value)}
                  placeholder="Например: cok, вода, öğrenmek"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="search"
                  data-testid="vocab-search"
                  className="field field-search h-12"
                />
                {query.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleQueryChange("")}
                    aria-label="Очистить поиск"
                    data-testid="vocab-search-clear"
                    className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="min-w-0">
              <span
                id="vocab-level-label"
                className="block text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted"
              >
                Частотный уровень
              </span>
              <div
                role="group"
                aria-labelledby="vocab-level-label"
                className="mt-2 grid grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1 sm:grid-cols-6"
              >
                {VOCAB_LEVELS.map((item) => {
                  const isActive = item.id === level;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLevelChange(item.id)}
                      aria-pressed={isActive}
                      data-testid={`vocab-level-${item.id}`}
                      className={cn(
                        "h-10 min-w-0 whitespace-nowrap rounded-xl px-1 text-xs font-bold transition-colors",
                        isActive
                          ? "bg-ink text-bg shadow-soft"
                          : "text-muted hover:bg-bg/60 hover:text-ink",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:mt-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <span
                id="vocab-category-label"
                className="shrink-0 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted sm:w-[5.5rem] sm:pt-2"
              >
                Категория
              </span>
              <div
                role="group"
                aria-labelledby="vocab-category-label"
                className="flex min-w-0 flex-wrap gap-1.5"
              >
                <FilterChip
                  label="Все"
                  active={category === "all"}
                  onClick={() => handleCategoryChange("all")}
                  testId="vocab-category-all"
                />
                {VOCAB_CATEGORIES.map((item) => (
                  <FilterChip
                    key={item}
                    label={VOCAB_CATEGORY_META[item].plural}
                    active={category === item}
                    onClick={() => handleCategoryChange(item)}
                    testId={`vocab-category-${item}`}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <span
                id="vocab-status-label"
                className="shrink-0 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted sm:w-[5.5rem] sm:pt-2"
              >
                Статус
              </span>
              <div
                role="group"
                aria-labelledby="vocab-status-label"
                className="flex min-w-0 flex-wrap gap-1.5"
              >
                {VOCAB_STATUS_FILTERS.map((item) => (
                  <FilterChip
                    key={item.id}
                    label={item.label}
                    active={statusFilter === item.id}
                    onClick={() => handleStatusFilterChange(item.id)}
                    testId={`vocab-status-${item.id}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p
            className="text-sm font-semibold text-ink-soft"
            role="status"
            data-testid="vocab-result-count"
          >
            {resultText}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span
              className="text-xs font-medium text-muted"
              data-testid="vocab-level-coverage"
            >
              {levelInfo.label} · ≈ {formatCoveragePercent(levelInfo.coveragePercent)}%
              корпуса
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                data-testid="vocab-reset"
                className="inline-flex items-center gap-1.5 rounded-full text-xs font-bold text-muted transition-colors hover:text-accent"
              >
                <CloseIcon className="h-3.5 w-3.5" />
                Сбросить фильтры
              </button>
            ) : null}
          </div>
        </div>

        {filtered.length > 0 ? (
          <div
            className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3"
            data-testid="vocab-grid"
          >
            {visibleWords.map((word) => (
              <VocabCard
                key={word.id}
                word={word}
                status={progress.status[String(word.id)] ?? null}
                onToggle={toggle}
              />
            ))}
          </div>
        ) : (
          <div
            data-testid="vocab-empty"
            className="mt-5 flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-bg/35 px-5 py-12 text-center sm:py-16"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <SearchIcon className="h-5 w-5" />
            </span>
            <p className="mt-4 font-display text-lg font-semibold tracking-[-0.03em] text-ink">
              Ничего не нашлось
            </p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Попробуйте изменить запрос или сбросить фильтры — в словаре{" "}
              {VOCAB_TOTAL} частотных слов.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              data-testid="vocab-reset-filters"
              className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-bg transition-transform hover:-translate-y-0.5"
            >
              <RotateCcwIcon className="h-4 w-4" />
              Сбросить фильтры
            </button>
          </div>
        )}

        {showLoadMore ? (
          <div className="mt-6 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setVisibleCount((count) => count + VOCAB_PAGE_SIZE)
              }
              data-testid="vocab-load-more"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-6 text-sm font-bold text-ink transition-all hover:-translate-y-0.5 hover:border-ink hover:bg-ink hover:text-bg"
            >
              <PlusIcon className="h-4 w-4" />
              Показать ещё {Math.min(VOCAB_PAGE_SIZE, remainingCount)}
            </button>
            <p className="text-xs text-muted tabular-nums">
              Показано {visibleWords.length} из {filtered.length}
            </p>
          </div>
        ) : null}

        <p className="mt-7 flex items-start gap-2 border-t border-line pt-4 text-xs leading-relaxed text-muted">
          <ShieldIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-good" />
          <span>
            {syncToAccount
              ? "Отметки «Выучено» и «Повторить» сохраняются в вашем аккаунте и синхронизируются между устройствами."
              : "Отметки «Выучено» и «Повторить» хранятся только в вашем браузере (localStorage) и никуда не отправляются."}{" "}
            Повторный клик по кнопке снимает отметку.
          </span>
        </p>
      </div>
    </div>
  );
}
