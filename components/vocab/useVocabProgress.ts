"use client";

import { useCallback, useEffect, useState } from "react";

import { useOptionalAccount } from "@/components/platform/account-context";
import {
  VOCAB_STORAGE_KEY,
  VOCAB_WORD_IDS,
  createEmptyVocabProgress,
  sanitizeVocabProgress,
  toggleVocabStatus,
  type VocabProgress,
  type VocabStatus,
} from "@/lib/vocab";

export interface VocabProgressController {
  progress: VocabProgress;
  hydrated: boolean;
  storageError: string | null;
  toggle: (id: number, target: VocabStatus) => void;
}

export interface UseVocabProgressOptions {
  syncToAccount?: boolean;
}

export function useVocabProgress(
  options?: UseVocabProgressOptions,
): VocabProgressController {
  const account = useOptionalAccount();
  const accountMode = Boolean(options?.syncToAccount && account);

  const [localProgress, setLocalProgress] = useState<VocabProgress>(() =>
    createEmptyVocabProgress(),
  );
  const [localHydrated, setLocalHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const progress = accountMode && account ? account.bundle.vocab : localProgress;
  const hydrated =
    accountMode && account ? account.hydrated : localHydrated;

  useEffect(() => {
    if (accountMode) {
      return;
    }

    let nextProgress = createEmptyVocabProgress();

    try {
      const raw = window.localStorage.getItem(VOCAB_STORAGE_KEY);

      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        const sanitized = sanitizeVocabProgress(parsed, VOCAB_WORD_IDS);

        if (sanitized) {
          nextProgress = sanitized;
        } else {
          // Гидрируем состояние из localStorage после монтирования.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setStorageError(
            "Сохранённые отметки слов были повреждены — словарь открылся с чистого листа.",
          );
        }
      }
    } catch {
      setStorageError(
        "Браузер не дал прочитать сохранённые отметки. Отмечать слова можно, но прогресс может не сохраниться.",
      );
    }

    setLocalProgress(nextProgress);
    setLocalHydrated(true);
  }, [accountMode]);

  useEffect(() => {
    if (!hydrated || accountMode) {
      return;
    }

    try {
      window.localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Сообщаем о проблеме с записью в хранилище.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStorageError(
        "Не удалось сохранить отметки: браузер запретил доступ к хранилищу. После перезагрузки страницы они могут пропасть.",
      );
    }
  }, [progress, hydrated, accountMode]);

  const toggle = useCallback(
    (id: number, target: VocabStatus) => {
      if (accountMode && account) {
        account.updateVocab((previous) => toggleVocabStatus(previous, id, target));
      } else {
        setLocalProgress((previous) => toggleVocabStatus(previous, id, target));
      }
    },
    [accountMode, account],
  );

  return { progress, hydrated, storageError, toggle };
}
